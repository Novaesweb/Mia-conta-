import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import {
  Wallet,
  Calendar,
  Layers,
  Repeat,
  BarChart3,
  Plus,
  Settings as SettingsIcon,
  Lock,
  ShieldCheck,
  Cloud,
  CloudCheck,
} from 'lucide-react';
import {
  Expense,
  InstallmentGroup,
  RecurringTemplate,
  UserFinancialSettings,
  ViewTab,
  ExpenseCategory,
  PaymentMethod,
  AccountRequest,
} from './types';
import {
  loadStoredData,
  saveExpenses,
  saveInstallments,
  saveRecurring,
  saveSettings,
  createInstallmentPurchase,
  ensureRecurringForMonth,
  exportMonthToCSV,
  exportFullBackupJSON,
  importBackupJSON,
  clearAllLocalData,
  DEFAULT_SETTINGS,
} from './lib/storage';
import { auth, ensureAppAuthenticated } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  subscribeToUserData,
  syncUserProfile,
  saveExpenseToFirestore,
  deleteExpenseFromFirestore,
  saveInstallmentGroupToFirestore,
  deleteInstallmentGroupFromFirestore,
  saveRecurringTemplateToFirestore,
  deleteRecurringTemplateFromFirestore,
  saveSettingsToFirestore,
  batchUpdateExpensesInFirestore,
  clearAllUserDataFromFirestore,
  fetchAllFirestoreData,
  syncAllDataToFirestore,
} from './lib/firestoreSync';
import { isSessionUnlocked, setSessionUnlocked, resetPinSecurity } from './lib/pinAuth';
import {
  subscribeToAccountRequests,
  fetchAllAccountRequests,
  getSavedSession,
  saveSession,
} from './lib/accountRequests';
import { PinLockScreen } from './components/PinLockScreen';
import { MotivationalTicker } from './components/MotivationalTicker';
import { MonthNavigator } from './components/MonthNavigator';
import { IndicatorsCards } from './components/IndicatorsCards';
import { ExpenseList } from './components/ExpenseList';
import { ExpenseModal } from './components/ExpenseModal';
import { InstallmentsPanel } from './components/InstallmentsPanel';
import { RecurringPanel } from './components/RecurringPanel';
import { CalendarView } from './components/CalendarView';
import { ReportsView } from './components/ReportsView';
import { SettingsModal } from './components/SettingsModal';
import { ApprovalPanelModal } from './components/ApprovalPanelModal';
import { DueRemindersModal } from './components/DueRemindersModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { SyncUpdateModal } from './components/SyncUpdateModal';
import { usePWAInstall } from './lib/usePWAInstall';
import {
  notifyBillAdded,
  checkAndNotify3DaysDue,
  getUpcomingDueBills,
  formatDisplayDate,
} from './lib/notifications';
import { formatBRL } from './lib/constants';
import { Bell, Download, RefreshCw } from 'lucide-react';

export default function App() {
  // Session & Authentication State
  const initialSession = useMemo(() => getSavedSession(), []);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isSessionUnlocked() || initialSession.isUnlocked);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => initialSession.isAdmin ?? true);
  const [currentAuthUser, setCurrentAuthUser] = useState<{ id: string; name: string; whatsapp: string } | null>(
    () => initialSession.user || null
  );

  // Account Requests & Approval Panel
  const [accountRequests, setAccountRequests] = useState<AccountRequest[]>([]);
  const [isApprovalPanelOpen, setIsApprovalPanelOpen] = useState(false);
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);
  const [isPWAInstallModalOpen, setIsPWAInstallModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const { isInstalled: isPWAInstalled } = usePWAInstall();
  const prevPendingCountRef = useRef<number>(0);

  // Current Month Navigation (YYYY-MM)
  const initialMonthKey = useMemo(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const [currentMonthKey, setCurrentMonthKey] = useState<string>(initialMonthKey);
  const [activeTab, setActiveTab] = useState<ViewTab>('overview');

  // Firebase state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);

  // Application Data States (Clean, 0 mock data)
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [installmentGroups, setInstallmentGroups] = useState<InstallmentGroup[]>([]);
  const [recurringTemplates, setRecurringTemplates] = useState<RecurringTemplate[]>([]);
  const [settings, setSettings] = useState<UserFinancialSettings>(DEFAULT_SETTINGS);

  // Modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Realtime subscription for account creation & approval notifications
  useEffect(() => {
    const unsubscribeAccounts = subscribeToAccountRequests((requests) => {
      setAccountRequests(requests);
      const pendingCount = requests.filter((r) => r.status === 'pending').length;

      // Realtime notification when a new account is registered while in the app!
      if (prevPendingCountRef.current > 0 && pendingCount > prevPendingCountRef.current) {
        const latest = requests.find((r) => r.status === 'pending');
        if (latest) {
          toast(
            (t) => (
              <div className="flex flex-col gap-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-400">
                  <span className="text-base">🔔</span>
                  <span>Novo cadastro para aprovar!</span>
                </div>
                <div className="text-slate-300">
                  <strong className="text-white">{latest.name}</strong> ({latest.whatsapp})
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toast.dismiss(t.id);
                    setIsApprovalPanelOpen(true);
                  }}
                  className="mt-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-bold self-start"
                >
                  Abrir Aprovações
                </button>
              </div>
            ),
            { duration: 8000 }
          );
        }
      }
      prevPendingCountRef.current = pendingCount;
    });

    return () => {
      unsubscribeAccounts();
    };
  }, []);

  // 1. Initial Load from Local Storage Cache
  useEffect(() => {
    const cached = loadStoredData();
    setExpenses(cached.expenses);
    setInstallmentGroups(cached.installmentGroups);
    setRecurringTemplates(cached.recurringTemplates);
    setSettings(cached.settings);
  }, []);

  // 3-Day upcoming bills notification check
  useEffect(() => {
    if (expenses.length > 0 && isUnlocked) {
      const due3Days = checkAndNotify3DaysDue(expenses);
      if (due3Days.length > 0) {
        toast(
          (t) => (
            <div className="flex flex-col gap-1 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-400">
                <span className="text-base">⏰</span>
                <span>Conta vencendo em 3 dias!</span>
              </div>
              <div className="text-slate-200">
                {due3Days.length === 1 ? (
                  <>
                    <strong>{due3Days[0].description}</strong> ({formatBRL(due3Days[0].amount)}) vence em{' '}
                    {formatDisplayDate(due3Days[0].dueDate)}.
                  </>
                ) : (
                  `Você tem ${due3Days.length} contas vencendo em 3 dias.`
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t.id);
                  setIsRemindersModalOpen(true);
                }}
                className="mt-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-[11px] self-start shadow-sm"
              >
                Ver Lembretes
              </button>
            </div>
          ),
          { duration: 9000 }
        );
      }
    }
  }, [expenses, isUnlocked]);

  // Reminders / upcoming bills data
  const remindersData = useMemo(() => getUpcomingDueBills(expenses), [expenses]);

  // 2. Reliable Firebase Connection & Realtime Cloud Sync
  useEffect(() => {
    let unsubscribeFirestore: (() => void) | null = null;

    ensureAppAuthenticated()
      .then((user) => {
        if (user) {
          setCurrentUser(user);
          setIsFirebaseConnected(true);
        }
      })
      .catch((err) => {
        console.error('Firebase connection error:', err);
      });

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setIsFirebaseConnected(!!user);

      if (user) {
        try {
          await syncUserProfile(user);

          // Fetch cloud data and sync with local
          const remoteData = await fetchAllFirestoreData(user.uid);
          const cached = loadStoredData();

          // Safely merge local and remote without losing any bills
          const mergedExpensesMap = new Map<string, Expense>();
          cached.expenses.forEach((e) => mergedExpensesMap.set(e.id, e));
          remoteData.expenses.forEach((e) => mergedExpensesMap.set(e.id, e));
          const mergedExpenses = Array.from(mergedExpensesMap.values());

          const mergedGroupsMap = new Map<string, InstallmentGroup>();
          cached.installmentGroups.forEach((g) => mergedGroupsMap.set(g.id, g));
          remoteData.installmentGroups.forEach((g) => mergedGroupsMap.set(g.id, g));
          const mergedGroups = Array.from(mergedGroupsMap.values());

          const mergedRecMap = new Map<string, RecurringTemplate>();
          cached.recurringTemplates.forEach((r) => mergedRecMap.set(r.id, r));
          remoteData.recurringTemplates.forEach((r) => mergedRecMap.set(r.id, r));
          const mergedRec = Array.from(mergedRecMap.values());

          const activeSettings =
            remoteData.settings && remoteData.settings.monthlyIncome > 0
              ? remoteData.settings
              : cached.settings;

          setExpenses(mergedExpenses);
          saveExpenses(mergedExpenses);
          setInstallmentGroups(mergedGroups);
          saveInstallments(mergedGroups);
          setRecurringTemplates(mergedRec);
          saveRecurring(mergedRec);
          setSettings(activeSettings);
          saveSettings(activeSettings);

          // Upload any local data that wasn't on the cloud yet
          if (mergedExpenses.length > remoteData.expenses.length || mergedGroups.length > remoteData.installmentGroups.length) {
            await syncAllDataToFirestore(user.uid, {
              expenses: mergedExpenses,
              installmentGroups: mergedGroups,
              recurringTemplates: mergedRec,
              settings: activeSettings,
            });
          }

          // Realtime listener
          unsubscribeFirestore = subscribeToUserData(user.uid, {
            onExpenses: (firestoreExpenses) => {
              setExpenses(firestoreExpenses);
              saveExpenses(firestoreExpenses);
            },
            onInstallments: (firestoreGroups) => {
              setInstallmentGroups(firestoreGroups);
              saveInstallments(firestoreGroups);
            },
            onRecurring: (firestoreTemplates) => {
              setRecurringTemplates(firestoreTemplates);
              saveRecurring(firestoreTemplates);
            },
            onSettings: (firestoreSettings) => {
              if (firestoreSettings.monthlyIncome > 0) {
                setSettings(firestoreSettings);
                saveSettings(firestoreSettings);
              }
            },
          });
        } catch (err) {
          console.error('Firestore listener setup error:', err);
        }
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, []);

  // Force sync / save all data directly to Firebase
  const handleForceSyncFirebase = async () => {
    let user = currentUser;
    if (!user) {
      user = await ensureAppAuthenticated();
      if (user) setCurrentUser(user);
    }
    if (!user) {
      toast.error('Não foi possível conectar ao Firebase no momento.');
      return;
    }
    try {
      await syncAllDataToFirestore(user.uid, {
        expenses,
        installmentGroups,
        recurringTemplates,
        settings,
      });
      setIsFirebaseConnected(true);
      toast.success(
        `Confirmado: ${expenses.length} contas e parcelamentos gravados permanentemente no Firebase!`,
        { icon: '☁️', duration: 4000 }
      );
    } catch {
      toast.error('Erro ao sincronizar com Firebase.');
    }
  };

  // Change Month Navigation
  const handleMonthChange = (newMonthKey: string) => {
    setCurrentMonthKey(newMonthKey);
    const { newExpenses, allExpenses } = ensureRecurringForMonth(
      newMonthKey,
      expenses,
      recurringTemplates
    );
    if (newExpenses.length > 0) {
      setExpenses(allExpenses);
      saveExpenses(allExpenses);
      if (currentUser) {
        batchUpdateExpensesInFirestore(currentUser.uid, newExpenses);
      }
      toast.success(`${newExpenses.length} contas fixas geradas para ${newMonthKey}!`, {
        icon: '🔄',
      });
    }
  };

  // Sync Recurring Manually
  const handleSyncRecurring = () => {
    if (recurringTemplates.length === 0) {
      toast('Nenhuma conta fixa cadastrada ainda. Adicione uma na aba "Contas Fixas".', { icon: 'ℹ️' });
      return;
    }
    const { newExpenses, allExpenses } = ensureRecurringForMonth(
      currentMonthKey,
      expenses,
      recurringTemplates
    );
    if (newExpenses.length > 0) {
      setExpenses(allExpenses);
      saveExpenses(allExpenses);
      if (currentUser) {
        batchUpdateExpensesInFirestore(currentUser.uid, newExpenses);
      }
      toast.success(`${newExpenses.length} contas fixas inseridas neste mês!`);
    } else {
      toast('Todas as contas fixas já estão inseridas neste mês.', { icon: 'ℹ️' });
    }
  };

  // 1. Toggle Single Expense Status (Pendente <-> Pago)
  const handleToggleStatus = (expenseId: string) => {
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    let toggledToPaid = false;
    let targetUpdatedExp: Expense | null = null;

    const updatedExpenses = expenses.map((exp) => {
      if (exp.id === expenseId) {
        const nextStatus = exp.status === 'paid' ? 'pending' : 'paid';
        toggledToPaid = nextStatus === 'paid';
        targetUpdatedExp = {
          ...exp,
          status: nextStatus as 'paid' | 'pending',
          paidAt: nextStatus === 'paid' ? todayStr : null,
          updatedAt: new Date().toISOString(),
        };
        return targetUpdatedExp;
      }
      return exp;
    });

    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);

    let affectedGroups: InstallmentGroup[] = [];

    // If it's an installment, recalculate group paid installments count
    const targetExp = expenses.find((e) => e.id === expenseId);
    if (targetExp?.type === 'installment' && targetExp.installmentDetails?.installmentId) {
      const gId = targetExp.installmentDetails.installmentId;
      const gExpenses = updatedExpenses.filter(
        (e) => e.type === 'installment' && e.installmentDetails?.installmentId === gId
      );
      const paidCount = gExpenses.filter((e) => e.status === 'paid').length;

      const updatedGroups = installmentGroups.map((g) => {
        if (g.id === gId) {
          const updatedG: InstallmentGroup = {
            ...g,
            paidInstallments: paidCount,
            status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
          };
          affectedGroups.push(updatedG);
          return updatedG;
        }
        return g;
      });
      setInstallmentGroups(updatedGroups);
      saveInstallments(updatedGroups);
    }

    if (currentUser && targetUpdatedExp) {
      saveExpenseToFirestore(currentUser.uid, targetUpdatedExp);
      if (affectedGroups.length > 0) {
        batchUpdateExpensesInFirestore(currentUser.uid, [], affectedGroups);
      }
    }

    if (toggledToPaid) {
      toast.success('Conta marcada como PAGA!', { icon: '✅' });
    } else {
      toast('Conta marcada como Pendente.', { icon: '⏳' });
    }
  };

  // 2. Pay All Visible at once
  const handlePayAllVisible = (visibleIds: string[]) => {
    if (visibleIds.length === 0) return;
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const idSet = new Set(visibleIds);

    const changedExpenses: Expense[] = [];

    const updatedExpenses = expenses.map((exp) => {
      if (idSet.has(exp.id) && exp.status === 'pending') {
        const updated = {
          ...exp,
          status: 'paid' as const,
          paidAt: todayStr,
          updatedAt: new Date().toISOString(),
        };
        changedExpenses.push(updated);
        return updated;
      }
      return exp;
    });

    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);

    // Recalculate affected installment groups
    const affectedGroupIds = new Set<string>();
    for (const exp of expenses) {
      if (idSet.has(exp.id) && exp.type === 'installment' && exp.installmentDetails?.installmentId) {
        affectedGroupIds.add(exp.installmentDetails.installmentId);
      }
    }

    let updatedGroupsList: InstallmentGroup[] = [];
    if (affectedGroupIds.size > 0) {
      const updatedGroups = installmentGroups.map((g) => {
        if (affectedGroupIds.has(g.id)) {
          const gExpenses = updatedExpenses.filter(
            (e) => e.type === 'installment' && e.installmentDetails?.installmentId === g.id
          );
          const paidCount = gExpenses.filter((e) => e.status === 'paid').length;
          const uGroup: InstallmentGroup = {
            ...g,
            paidInstallments: paidCount,
            status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
          };
          updatedGroupsList.push(uGroup);
          return uGroup;
        }
        return g;
      });
      setInstallmentGroups(updatedGroups);
      saveInstallments(updatedGroups);
    }

    if (currentUser && changedExpenses.length > 0) {
      batchUpdateExpensesInFirestore(currentUser.uid, changedExpenses, updatedGroupsList);
    }

    toast.success(`${changedExpenses.length} contas quitadas com sucesso!`, { icon: '🎉' });
  };

  // 3. Save Single Expense
  const handleSaveSingle = (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newExp: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    saveExpenses(updated);

    if (currentUser) {
      saveExpenseToFirestore(currentUser.uid, newExp);
    }

    notifyBillAdded({
      description: newExp.description,
      amount: newExp.amount,
      dueDate: newExp.dueDate,
      type: 'single',
    });

    toast.success(
      `Conta "${newExp.description}" de ${formatBRL(newExp.amount)} cadastrada com sucesso!`,
      { icon: '🔔' }
    );
  };

  // 4. Save Installment Purchase
  const handleSaveInstallment = (params: {
    title: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    totalAmount: number;
    installmentAmount: number;
    installmentsCount: number;
    firstDueDate: string;
    firstPaid: boolean;
    notes?: string;
  }) => {
    const { group, expenses: newInstallmentExpenses } = createInstallmentPurchase(params);

    const updatedGroups = [group, ...installmentGroups];
    const updatedExpenses = [...newInstallmentExpenses, ...expenses];

    setInstallmentGroups(updatedGroups);
    setExpenses(updatedExpenses);

    saveInstallments(updatedGroups);
    saveExpenses(updatedExpenses);

    if (currentUser) {
      saveInstallmentGroupToFirestore(currentUser.uid, group, newInstallmentExpenses);
    }

    notifyBillAdded({
      description: params.title,
      amount: params.totalAmount,
      dueDate: params.firstDueDate,
      type: 'installment',
      installmentsCount: params.installmentsCount,
    });

    toast.success(
      `Compra "${params.title}" parcelada em ${params.installmentsCount}x de ${formatBRL(
        params.installmentAmount
      )} cadastrada!`,
      { duration: 4500, icon: '💳' }
    );
  };

  // 5. Save Recurring Account
  const handleSaveRecurring = (params: {
    title: string;
    amount: number;
    dueDay: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) => {
    const newTemplate: RecurringTemplate = {
      id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: params.title,
      amount: params.amount,
      dueDay: params.dueDay,
      category: params.category,
      paymentMethod: params.paymentMethod,
      active: true,
      notes: params.notes,
      createdAt: new Date().toISOString(),
    };

    const updatedTemplates = [newTemplate, ...recurringTemplates];
    setRecurringTemplates(updatedTemplates);
    saveRecurring(updatedTemplates);

    if (currentUser) {
      saveRecurringTemplateToFirestore(currentUser.uid, newTemplate);
    }

    const { newExpenses, allExpenses } = ensureRecurringForMonth(
      currentMonthKey,
      expenses,
      updatedTemplates
    );
    setExpenses(allExpenses);
    saveExpenses(allExpenses);

    if (currentUser && newExpenses.length > 0) {
      batchUpdateExpensesInFirestore(currentUser.uid, newExpenses);
    }

    notifyBillAdded({
      description: params.title,
      amount: params.amount,
      type: 'recurring',
    });

    toast.success(`Conta fixa "${params.title}" de ${formatBRL(params.amount)} cadastrada com sucesso!`, {
      icon: '🔄',
    });
  };

  // 6. Update Existing Expense
  const handleUpdateExpense = (updatedExpense: Expense) => {
    const updated = expenses.map((e) => (e.id === updatedExpense.id ? updatedExpense : e));
    setExpenses(updated);
    saveExpenses(updated);

    if (currentUser) {
      saveExpenseToFirestore(currentUser.uid, updatedExpense);
    }

    toast.success('Despesa atualizada!');
  };

  // 7. Delete Expense
  const handleDeleteExpense = (id: string) => {
    const target = expenses.find((e) => e.id === id);
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    saveExpenses(updated);

    let updatedGroup: InstallmentGroup | undefined;
    if (target?.type === 'installment' && target.installmentDetails?.installmentId) {
      const gId = target.installmentDetails.installmentId;
      const gExpenses = updated.filter(
        (e) => e.type === 'installment' && e.installmentDetails?.installmentId === gId
      );
      const paidCount = gExpenses.filter((e) => e.status === 'paid').length;
      const updatedGroups = installmentGroups.map((g) => {
        if (g.id === gId) {
          const ug = { ...g, paidInstallments: paidCount };
          updatedGroup = ug;
          return ug;
        }
        return g;
      });
      setInstallmentGroups(updatedGroups);
      saveInstallments(updatedGroups);
    }

    if (currentUser) {
      deleteExpenseFromFirestore(currentUser.uid, id);
      if (updatedGroup) {
        batchUpdateExpensesInFirestore(currentUser.uid, [], [updatedGroup]);
      }
    }

    toast.success('Despesa excluída.');
  };

  // 8. Advance Single Next Installment in Group
  const handleAdvanceInstallment = (groupId: string) => {
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

    const pending = expenses
      .filter((e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId && e.status === 'pending')
      .sort((a, b) => (a.installmentDetails?.installmentNumber || 0) - (b.installmentDetails?.installmentNumber || 0));

    if (pending.length === 0) {
      toast('Todas as parcelas deste parcelamento já foram pagas!', { icon: 'ℹ️' });
      return;
    }

    const nextToPay = pending[0];
    let updatedNextToPay: Expense | null = null;
    const updatedExpenses = expenses.map((e) => {
      if (e.id === nextToPay.id) {
        updatedNextToPay = {
          ...e,
          status: 'paid' as const,
          paidAt: todayStr,
          updatedAt: new Date().toISOString(),
        };
        return updatedNextToPay;
      }
      return e;
    });

    const gExpenses = updatedExpenses.filter(
      (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
    );
    const paidCount = gExpenses.filter((e) => e.status === 'paid').length;

    let targetGroupUpdated: InstallmentGroup | undefined;
    const updatedGroups = installmentGroups.map((g) => {
      if (g.id === groupId) {
        const ug: InstallmentGroup = {
          ...g,
          paidInstallments: paidCount,
          status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
        };
        targetGroupUpdated = ug;
        return ug;
      }
      return g;
    });

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses);
    saveInstallments(updatedGroups);

    if (currentUser && updatedNextToPay) {
      batchUpdateExpensesInFirestore(
        currentUser.uid,
        [updatedNextToPay],
        targetGroupUpdated ? [targetGroupUpdated] : []
      );
    }

    toast.success(
      `Parcela ${nextToPay.installmentDetails?.installmentNumber}/${nextToPay.installmentDetails?.totalInstallments} antecipada e quitada!`,
      { icon: '🚀' }
    );
  };

  // 9. Pay Off All Remaining Installments in Group
  const handlePayOffAllInstallments = (groupId: string) => {
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const changedExpenses: Expense[] = [];

    const updatedExpenses = expenses.map((e) => {
      if (e.type === 'installment' && e.installmentDetails?.installmentId === groupId && e.status === 'pending') {
        const updated = {
          ...e,
          status: 'paid' as const,
          paidAt: todayStr,
          updatedAt: new Date().toISOString(),
        };
        changedExpenses.push(updated);
        return updated;
      }
      return e;
    });

    const gExpenses = updatedExpenses.filter(
      (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
    );
    const paidCount = gExpenses.length;

    let targetGroupUpdated: InstallmentGroup | undefined;
    const updatedGroups = installmentGroups.map((g) => {
      if (g.id === groupId) {
        const ug: InstallmentGroup = {
          ...g,
          paidInstallments: paidCount,
          status: 'completed' as const,
        };
        targetGroupUpdated = ug;
        return ug;
      }
      return g;
    });

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses);
    saveInstallments(updatedGroups);

    if (currentUser && changedExpenses.length > 0) {
      batchUpdateExpensesInFirestore(
        currentUser.uid,
        changedExpenses,
        targetGroupUpdated ? [targetGroupUpdated] : []
      );
    }

    toast.success('Todas as parcelas restantes foram quitadas!', { icon: '🎉' });
  };

  // 10. Delete Entire Installment Group
  const handleDeleteGroup = (groupId: string) => {
    const associatedExpenses = expenses.filter(
      (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
    );
    const associatedIds = associatedExpenses.map((e) => e.id);

    const updatedExpenses = expenses.filter(
      (e) => !(e.type === 'installment' && e.installmentDetails?.installmentId === groupId)
    );
    const updatedGroups = installmentGroups.filter((g) => g.id !== groupId);

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses);
    saveInstallments(updatedGroups);

    if (currentUser) {
      deleteInstallmentGroupFromFirestore(currentUser.uid, groupId, associatedIds);
    }

    toast.success('Parcelamento e todas as parcelas foram removidos.');
  };

  // 11. Recurring Toggle & Delete
  const handleToggleRecurringActive = (id: string) => {
    let updatedTemplate: RecurringTemplate | undefined;
    const updated = recurringTemplates.map((t) => {
      if (t.id === id) {
        const ut = { ...t, active: !t.active };
        updatedTemplate = ut;
        return ut;
      }
      return t;
    });
    setRecurringTemplates(updated);
    saveRecurring(updated);

    if (currentUser && updatedTemplate) {
      saveRecurringTemplateToFirestore(currentUser.uid, updatedTemplate);
    }

    toast.success('Status da recorrência atualizado.');
  };

  const handleDeleteRecurringTemplate = (id: string) => {
    const updated = recurringTemplates.filter((t) => t.id !== id);
    setRecurringTemplates(updated);
    saveRecurring(updated);

    if (currentUser) {
      deleteRecurringTemplateFromFirestore(currentUser.uid, id);
    }

    toast.success('Conta fixa removida.');
  };

  // 12. Income and Settings Update
  const handleUpdateIncome = (newIncome: number) => {
    const updated = { ...settings, monthlyIncome: newIncome };
    setSettings(updated);
    saveSettings(updated);

    if (currentUser) {
      saveSettingsToFirestore(currentUser.uid, updated);
    }

    toast.success(`Renda atualizada para ${formatBRL(newIncome)}`);
  };

  const handleSaveSettings = (newSettings: UserFinancialSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);

    if (currentUser) {
      saveSettingsToFirestore(currentUser.uid, newSettings);
    }

    toast.success('Preferências salvas com sucesso!');
  };

  // 13. Export & Import
  const handleExportCSV = () => {
    exportMonthToCSV(currentMonthKey, expenses);
    toast.success(`Planilha CSV de ${currentMonthKey} exportada!`);
  };

  const handleExportBackup = () => {
    exportFullBackupJSON({
      expenses,
      installmentGroups,
      recurringTemplates,
      settings,
    });
    toast.success('Backup JSON completo baixado com sucesso!');
  };

  const handleImportBackup = (content: string) => {
    const result = importBackupJSON(content);
    if (result.success && result.data) {
      setExpenses(result.data.expenses);
      setInstallmentGroups(result.data.installmentGroups);
      setRecurringTemplates(result.data.recurringTemplates);
      setSettings(result.data.settings);

      if (currentUser) {
        batchUpdateExpensesInFirestore(currentUser.uid, result.data.expenses, result.data.installmentGroups);
        saveSettingsToFirestore(currentUser.uid, result.data.settings);
        for (const t of result.data.recurringTemplates) {
          saveRecurringTemplateToFirestore(currentUser.uid, t);
        }
      }

      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleClearAll = async () => {
    clearAllLocalData();
    resetPinSecurity();
    setExpenses([]);
    setInstallmentGroups([]);
    setRecurringTemplates([]);
    setSettings(DEFAULT_SETTINGS);

    if (currentUser) {
      await clearAllUserDataFromFirestore(currentUser.uid);
    }

    toast.success('Todos os dados foram zerados com sucesso.');
  };

  // Handle Interactive Sync with Progress Modal
  const handlePerformSync = useCallback(async () => {
    try {
      if (currentUser) {
        const remoteData = await fetchAllFirestoreData(currentUser.uid);
        setExpenses(remoteData.expenses);
        saveExpenses(remoteData.expenses);
        setInstallmentGroups(remoteData.installmentGroups);
        saveInstallments(remoteData.installmentGroups);
        setRecurringTemplates(remoteData.recurringTemplates);
        saveRecurring(remoteData.recurringTemplates);
        if (remoteData.settings && remoteData.settings.monthlyIncome > 0) {
          setSettings(remoteData.settings);
          saveSettings(remoteData.settings);
        }
      } else {
        const cached = loadStoredData();
        setExpenses(cached.expenses);
        setInstallmentGroups(cached.installmentGroups);
        setRecurringTemplates(cached.recurringTemplates);
        setSettings(cached.settings);
      }
      return {
        success: true,
        message: 'Tudo 100% atualizado e sincronizado com o Firebase!',
      };
    } catch {
      return {
        success: false,
        message: 'Falha ao buscar dados na nuvem. Verifique sua conexão.',
      };
    }
  }, [currentUser]);

  // Lock the app screen with 6-digit PIN
  const handleLockApp = () => {
    setSessionUnlocked(false);
    saveSession({ isUnlocked: false, isAdmin: false });
    setIsUnlocked(false);
    setCurrentAuthUser(null);
    toast('Aplicativo bloqueado.', { icon: '🔒' });
  };

  // Pending approval requests counter for admin notifications
  const pendingRequestsCount = useMemo(() => {
    return accountRequests.filter((r) => r.status === 'pending').length;
  }, [accountRequests]);

  // Current month expenses filter
  const monthExpenses = useMemo(() => {
    return expenses.filter((e) => e.monthKey === currentMonthKey);
  }, [expenses, currentMonthKey]);

  // If locked, render 6-Digit PIN Screen
  if (!isUnlocked) {
    return (
      <>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid #334155',
              fontSize: '13px',
            },
          }}
        />
        <PinLockScreen
          onUnlocked={(adminMode = true, user) => {
            setIsUnlocked(true);
            setIsAdmin(adminMode);
            if (user) {
              setCurrentAuthUser(user);
            }
          }}
          onResetAllData={handleClearAll}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white pb-14 sm:pb-8">
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0f172a',
            color: '#f8fafc',
            border: '1px solid #334155',
            fontSize: '13px',
          },
        }}
      />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 px-3 sm:px-6 pt-6 sm:pt-4 pb-3 sm:pb-3.5 shadow-lg transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/25 shrink-0">
              <Wallet className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  Contas em Dia
                </span>
                <span className="hidden md:inline-block px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Gestão Pessoal
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden lg:block truncate">
                Contas do mês • Compras parceladas • Despesas fixas
              </p>
            </div>
          </div>

          {/* User Quick Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Logged in User chip */}
            {currentAuthUser && (
              <div className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-slate-400 text-[10px]">Usuário:</span>
                <span className="font-bold text-white max-w-[100px] truncate">{currentAuthUser.name}</span>
              </div>
            )}

            {/* Live Firebase Cloud indicator */}
            <div
              className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                isFirebaseConnected
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
              title={
                isFirebaseConnected
                  ? 'Salvo permanentemente na nuvem Firebase'
                  : 'Conectando ao Firebase...'
              }
            >
              <CloudCheck className={`w-3.5 h-3.5 ${isFirebaseConnected ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span className="hidden lg:inline">{isFirebaseConnected ? 'Firebase Ativo' : 'Conectando...'}</span>
            </div>

            {/* Botão Atualizar com Porcentagem e Sincronização */}
            <button
              type="button"
              onClick={() => setIsSyncModalOpen(true)}
              className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 hover:text-white border border-indigo-500/40 text-xs font-bold flex items-center gap-1 sm:gap-1.5 transition-all shadow-sm active:scale-95"
              title="Buscar e baixar atualizações do Firebase em tempo real"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Atualizar</span>
            </button>

            {/* Due Reminders Bell Button & Badge */}
            <button
              type="button"
              onClick={() => setIsRemindersModalOpen(true)}
              className={`relative p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${
                remindersData.dueIn3Days.length > 0
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 animate-pulse'
                  : remindersData.totalUpcomingCount > 0
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title="Lembretes de Vencimento (Contas em 3 dias)"
            >
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Lembretes</span>
              {remindersData.totalUpcomingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-slate-950">
                  {remindersData.totalUpcomingCount}
                </span>
              )}
            </button>

            {/* Baixar / Instalar App Button */}
            {!isPWAInstalled && (
              <button
                type="button"
                onClick={() => setIsPWAInstallModalOpen(true)}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 text-xs font-semibold transition-all active:scale-95 shadow-sm"
                title="Instalar ou Baixar o Aplicativo no Celular"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline">Baixar App</span>
              </button>
            )}

            {/* Admin Approvals Button & Badge with real-time pending counter */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsApprovalPanelOpen(true)}
                className={`relative p-1.5 sm:px-2 sm:py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${
                  pendingRequestsCount > 0
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 animate-pulse'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                title="Painel de Aprovações de Novos Cadastros"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden md:inline">Aprovações</span>
                {pendingRequestsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-slate-950">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            )}

            {/* Nova Conta Button */}
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setIsExpenseModalOpen(true);
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1 shadow-md shadow-indigo-600/25 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Nova Conta</span>
            </button>

            {/* Lock App Button */}
            <button
              type="button"
              onClick={handleLockApp}
              className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors shadow-sm active:scale-95"
              title="Bloquear aplicativo"
            >
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden lg:inline">Bloquear</span>
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
              title="Configurações e Backup"
            >
              <SettingsIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-5 py-2.5 space-y-2.5 sm:space-y-3">
        {/* 1. Motivational & Impact Banner (rotates every 1 minute) */}
        {settings.showMotivationalBanner && (
          <MotivationalTicker intervalSeconds={settings.phraseIntervalSeconds || 60} />
        )}

        {/* 1.1 Upcoming 3-Days Due Alert Banner */}
        {remindersData.dueIn3Days.length > 0 && (
          <div className="p-2 sm:p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2 text-xs animate-in fade-in">
            <div className="flex items-center gap-2 text-amber-300">
              <span className="p-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold shrink-0">⏰</span>
              <span>
                <strong>{remindersData.dueIn3Days.length} conta{remindersData.dueIn3Days.length > 1 ? 's' : ''}</strong> com vencimento em <strong>3 dias</strong> ({remindersData.dueIn3Days.map((e) => e.description).slice(0, 2).join(', ')}{remindersData.dueIn3Days.length > 2 ? '...' : ''})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsRemindersModalOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] whitespace-nowrap shadow-sm active:scale-95 transition-all"
            >
              Ver Lembretes
            </button>
          </div>
        )}

        {/* 2. Month Navigator (Past/Future, Selectors, Current Month) */}
        <MonthNavigator
          currentMonthKey={currentMonthKey}
          onMonthChange={handleMonthChange}
          pendingCount={monthExpenses.filter((e) => e.status === 'pending').length}
          overdueCount={monthExpenses.filter((e) => e.status === 'pending').length}
        />

        {/* 3. Real-time Indicators (Total, Pago, Pendente, Vencidas) */}
        <IndicatorsCards
          expenses={monthExpenses}
          monthlyIncome={settings.monthlyIncome}
          onUpdateIncome={handleUpdateIncome}
        />

        {/* 4. Navigation View Tabs (Overview, Meus Parcelamentos, Contas Fixas, Calendário, Relatórios) */}
        <div className="flex items-center border-b border-slate-800/80 gap-1 overflow-x-auto no-scrollbar pt-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-1.5 px-2.5 rounded-t-lg flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Despesas do Mês ({monthExpenses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('installments')}
            className={`py-2 px-3 rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'installments'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Meus Parcelamentos ({installmentGroups.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('recurring')}
            className={`py-2 px-3 rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'recurring'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Contas Fixas ({recurringTemplates.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`py-2 px-3 rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'calendar'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendário de Vencimentos</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`py-2 px-3 rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'reports'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Relatórios & Gráficos</span>
          </button>
        </div>

        {/* 5. Tab Content Views */}
        <div className="pt-1">
          {activeTab === 'overview' && (
            <ExpenseList
              expenses={monthExpenses}
              currentMonthKey={currentMonthKey}
              onToggleStatus={handleToggleStatus}
              onEdit={(exp) => {
                setEditingExpense(exp);
                setIsExpenseModalOpen(true);
              }}
              onDelete={handleDeleteExpense}
              onPayAllVisible={handlePayAllVisible}
              onOpenNewModal={() => {
                setEditingExpense(null);
                setIsExpenseModalOpen(true);
              }}
              onExportCSV={handleExportCSV}
            />
          )}

          {activeTab === 'installments' && (
            <InstallmentsPanel
              groups={installmentGroups}
              expenses={expenses}
              onAdvanceInstallment={handleAdvanceInstallment}
              onPayOffAllInstallments={handlePayOffAllInstallments}
              onDeleteGroup={handleDeleteGroup}
              onOpenNewModal={() => {
                setEditingExpense(null);
                setIsExpenseModalOpen(true);
              }}
            />
          )}

          {activeTab === 'recurring' && (
            <RecurringPanel
              templates={recurringTemplates}
              onToggleActive={handleToggleRecurringActive}
              onDeleteTemplate={handleDeleteRecurringTemplate}
              onOpenNewModal={() => {
                setEditingExpense(null);
                setIsExpenseModalOpen(true);
              }}
              onSyncForMonth={handleSyncRecurring}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              currentMonthKey={currentMonthKey}
              expenses={expenses}
              onToggleStatus={handleToggleStatus}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              expenses={expenses}
              currentMonthKey={currentMonthKey}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 border-t border-slate-800 backdrop-blur-lg px-1.5 py-1 flex items-center justify-around text-[10px] font-medium text-slate-400 shadow-xl">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors ${
            activeTab === 'overview' ? 'text-indigo-400 font-bold' : 'hover:text-slate-200'
          }`}
        >
          <Wallet className="w-4 h-4 mb-0.5" />
          <span>Despesas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('installments')}
          className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors ${
            activeTab === 'installments' ? 'text-indigo-400 font-bold' : 'hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 mb-0.5" />
          <span>Parcelas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recurring')}
          className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors ${
            activeTab === 'recurring' ? 'text-indigo-400 font-bold' : 'hover:text-slate-200'
          }`}
        >
          <Repeat className="w-4 h-4 mb-0.5" />
          <span>Fixas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calendar')}
          className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors ${
            activeTab === 'calendar' ? 'text-indigo-400 font-bold' : 'hover:text-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span>Calendário</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`flex flex-col items-center py-1 px-2 rounded-lg transition-colors ${
            activeTab === 'reports' ? 'text-indigo-400 font-bold' : 'hover:text-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4 mb-0.5" />
          <span>Relatórios</span>
        </button>
      </nav>

      {/* Modals */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        currentMonthKey={currentMonthKey}
        onSaveSingle={handleSaveSingle}
        onSaveInstallment={handleSaveInstallment}
        onSaveRecurring={handleSaveRecurring}
        editingExpense={editingExpense}
        onUpdateExpense={handleUpdateExpense}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onExportBackupJSON={handleExportBackup}
        onImportBackupJSON={handleImportBackup}
        onClearAll={handleClearAll}
        isFirebaseConnected={isFirebaseConnected}
        onForceSyncFirebase={handleForceSyncFirebase}
        onOpenApprovals={() => setIsApprovalPanelOpen(true)}
        pendingApprovalsCount={pendingRequestsCount}
      />

      <ApprovalPanelModal
        isOpen={isApprovalPanelOpen}
        onClose={() => setIsApprovalPanelOpen(false)}
        requests={accountRequests}
        onRefresh={() => fetchAllAccountRequests().then(setAccountRequests)}
      />

      <DueRemindersModal
        isOpen={isRemindersModalOpen}
        onClose={() => setIsRemindersModalOpen(false)}
        expenses={expenses}
        onTogglePay={handleToggleStatus}
      />

      <PWAInstallModal
        isOpen={isPWAInstallModalOpen}
        onClose={() => setIsPWAInstallModalOpen(false)}
      />

      <SyncUpdateModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onPerformSync={handlePerformSync}
      />
    </div>
  );
}
