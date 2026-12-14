import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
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
  FilterStatus,
  ExpenseCategory,
  PaymentMethod,
  AccountRequest,
  ExpenseUpdateOptions,
} from './types';
import { updateExpenseWithInstallmentLogic } from './lib/installmentManager';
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
  clearUserData,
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
  ADMIN_TI_WHATSAPP,
} from './lib/accountRequests';
import { PinLockScreen } from './components/PinLockScreen';
import { FintechHeader } from './components/FintechHeader';
import { FintechHeroCard } from './components/FintechHeroCard';
import { FintechAiInsightCard } from './components/FintechAiInsightCard';
import { FintechExpenseList } from './components/FintechExpenseList';
import { FintechBottomNav } from './components/FintechBottomNav';
import { ExpenseModal } from './components/ExpenseModal';
import { CalendarView } from './components/CalendarView';
import { SettingsModal } from './components/SettingsModal';
import { ApprovalPanelModal } from './components/ApprovalPanelModal';
import { DueRemindersModal } from './components/DueRemindersModal';
import { WhatsNewModal, WHATS_NEW_STORAGE_KEY } from './components/WhatsNewModal';
import { AppInfoModal } from './components/AppInfoModal';
import { AppUpdatePromptModal } from './components/AppUpdatePromptModal';
import { DeleteInstallmentConfirmModal } from './components/DeleteInstallmentConfirmModal';
import { NotificationPermissionPrompt } from './components/NotificationPermissionPrompt';
import {
  notifyBillAdded,
  notifyBillPaid,
  checkAndNotify3DaysDue,
  checkAndNotifyMorningGreeting,
  syncUpcomingBillsToServiceWorker,
  getUpcomingDueBills,
  formatDisplayDate,
} from './lib/notifications';
import { formatBRL } from './lib/constants';
import { AppUpdateInfo, checkForAppUpdate, subscribeToAppUpdate } from './lib/appUpdater';
import { initAndroidStatusBar, registerAndroidBackButton, registerAndroidAppResume } from './lib/androidNative';

export default function App() {
  // Session & Authentication State
  const initialSession = useMemo(() => getSavedSession(), []);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isSessionUnlocked() && initialSession.isUnlocked);
  const [isAdmin, setIsAdmin] = useState<boolean>(
    () => (isSessionUnlocked() && initialSession.isUnlocked ? (initialSession.isAdmin ?? false) : false)
  );
  const [currentAuthUser, setCurrentAuthUser] = useState<{ id: string; name: string; whatsapp: string } | null>(
    () => (isSessionUnlocked() && initialSession.isUnlocked ? initialSession.user || (initialSession.isAdmin ? { id: 'admin', name: 'Lucas Alencar', whatsapp: ADMIN_TI_WHATSAPP } : null) : null)
  );

  // Active User ID for complete logical separation
  const activeUserId = useMemo(() => {
    if (currentAuthUser?.id) return currentAuthUser.id;
    if (isAdmin) return 'admin';
    return '';
  }, [currentAuthUser, isAdmin]);

  // Account Requests & Approval Panel
  const [accountRequests, setAccountRequests] = useState<AccountRequest[]>([]);
  const [isApprovalPanelOpen, setIsApprovalPanelOpen] = useState(false);
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);
  const [isAppInfoOpen, setIsAppInfoOpen] = useState(false);
  const [appUpdateInfo, setAppUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [isUpdateBannerDismissed, setIsUpdateBannerDismissed] = useState(false);
  const [dismissedUpdateVersion, setDismissedUpdateVersion] = useState<string | null>(null);

  useEffect(() => {
    initAndroidStatusBar();

    const handleIncomingUpdate = (info: AppUpdateInfo) => {
      setAppUpdateInfo(info);
      if (info.hasUpdate) {
        setIsUpdateBannerDismissed(false);
      }
    };

    checkForAppUpdate()
      .then(handleIncomingUpdate)
      .catch(() => {});

    const unsubRealtime = subscribeToAppUpdate(handleIncomingUpdate);
    const unsubResume = registerAndroidAppResume(() => {
      checkForAppUpdate()
        .then(handleIncomingUpdate)
        .catch(() => {});
    });

    return () => {
      unsubRealtime();
      unsubResume();
    };
  }, []);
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

  // Application Data States (Isolated per activeUserId)
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [installmentGroups, setInstallmentGroups] = useState<InstallmentGroup[]>([]);
  const [recurringTemplates, setRecurringTemplates] = useState<RecurringTemplate[]>([]);
  const [settings, setSettings] = useState<UserFinancialSettings>(DEFAULT_SETTINGS);

  // Modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // What's New Updates Modal (Shows once automatically on entry, never again once dismissed)
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WHATS_NEW_STORAGE_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  // Eye Toggle State (Ocultar/Mostrar quanto estou devendo)
  const HIDE_DEBT_STORAGE_KEY = 'contas_em_dia_hide_debt_amounts_v1';
  const [hideValues, setHideValues] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIDE_DEBT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleHideValues = useCallback(() => {
    let nextValue = false;
    setHideValues((prev) => {
      nextValue = !prev;
      return nextValue;
    });

    try {
      localStorage.setItem(HIDE_DEBT_STORAGE_KEY, String(nextValue));
    } catch {
      // ignore
    }

    setTimeout(() => {
      toast(nextValue ? 'Valores das dívidas ocultados 🙈' : 'Valores das dívidas visíveis 👁️', {
        icon: nextValue ? '🔒' : '👁️',
        duration: 2200,
      });
    }, 0);
  }, []);

  // Realtime subscription for account creation & approval notifications (Admin only)
  useEffect(() => {
    const unsubscribeAccounts = subscribeToAccountRequests((requests) => {
      setAccountRequests(requests);
      const pendingCount = requests.filter((r) => r.status === 'pending').length;

      // Realtime notification when a new account is registered while in the app!
      if (isAdmin && prevPendingCountRef.current > 0 && pendingCount > prevPendingCountRef.current) {
        const latest = requests.find((r) => r.status === 'pending');
        if (latest) {
          setTimeout(() => {
            toast(
              (t) => (
                <div className="flex flex-col gap-1 text-xs text-left">
                  <div className="flex items-center gap-1.5 font-bold text-amber-500">
                    <span className="text-base">🔔</span>
                    <span>Novo cadastro para aprovar!</span>
                  </div>
                  <div className="text-slate-700">
                    <strong className="text-slate-900">{latest.name}</strong> ({latest.whatsapp})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      toast.dismiss(t.id);
                      setIsApprovalPanelOpen(true);
                    }}
                    className="mt-1 px-2.5 py-1 bg-[#6332ec] hover:bg-[#4d16c9] text-white rounded text-[11px] font-bold self-start cursor-pointer"
                  >
                    Abrir Aprovações
                  </button>
                </div>
              ),
              { duration: 8000 }
            );
          }, 100);
        }
      }
      prevPendingCountRef.current = pendingCount;
    });

    return () => {
      unsubscribeAccounts();
    };
  }, [isAdmin]);

  // 1. Initial Load & Switch of User Data (strictly scoped to activeUserId)
  useEffect(() => {
    if (!isUnlocked || !activeUserId) {
      setExpenses([]);
      setInstallmentGroups([]);
      setRecurringTemplates([]);
      setSettings(DEFAULT_SETTINGS);
      return;
    }

    const cached = loadStoredData(activeUserId);
    setExpenses(cached.expenses);
    setInstallmentGroups(cached.installmentGroups);
    setRecurringTemplates(cached.recurringTemplates);
    setSettings(cached.settings);
  }, [isUnlocked, activeUserId]);

  // 3-Day upcoming bills notification check & sync to background Service Worker
  useEffect(() => {
    if (expenses.length > 0 && isUnlocked) {
      // Sync pending bills to Service Worker & IndexedDB so background checks work even with app closed
      syncUpcomingBillsToServiceWorker(expenses);

      const due3Days = checkAndNotify3DaysDue(expenses);
      if (due3Days.length > 0) {
        setTimeout(() => {
          toast(
            (t) => (
              <div className="flex flex-col gap-1 text-xs text-left">
                <div className="flex items-center gap-1.5 font-bold text-amber-600">
                  <span className="text-base">⏰</span>
                  <span>Conta vencendo em 3 dias!</span>
                </div>
                <div className="text-slate-700">
                  {due3Days.length === 1 ? (
                    <>
                      <strong className="text-slate-900">{due3Days[0].description}</strong> ({formatBRL(due3Days[0].amount)}) vence em{' '}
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
                  className="mt-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-[11px] self-start shadow-xs cursor-pointer"
                >
                  Ver Lembretes
                </button>
              </div>
            ),
            { duration: 9000 }
          );
        }, 300);
      }

      // Morning bills reminder & greeting check
      const morningGreeting = checkAndNotifyMorningGreeting(expenses);
      if (morningGreeting) {
        setTimeout(() => {
          toast(morningGreeting, {
            icon: '☀️',
            style: {
              background: '#ffffff',
              color: '#78350f',
              fontWeight: 'bold',
              fontSize: '13px',
              border: '1px solid #fef3c7',
            },
            duration: 8000,
          });
        }, 500);
      }
    }
  }, [expenses, isUnlocked]);

  // Reminders / upcoming bills data
  const remindersData = useMemo(() => getUpcomingDueBills(expenses), [expenses]);

  // 2. Reliable Firebase Connection & Realtime Cloud Sync Isolated per activeUserId
  useEffect(() => {
    if (!isUnlocked || !activeUserId) return;
    let unsubscribeFirestore: (() => void) | null = null;

    ensureAppAuthenticated()
      .then(async (user) => {
        if (user) {
          setCurrentUser(user);
          setIsFirebaseConnected(true);

          try {
            await syncUserProfile(user);

            // Fetch cloud data for this specific activeUserId
            const remoteData = await fetchAllFirestoreData(activeUserId);
            const cached = loadStoredData(activeUserId);

            // Safely merge local and remote without mixing users
            const mergedExpensesMap = new Map<string, Expense>();
            cached.expenses.forEach((e) => mergedExpensesMap.set(e.id, { ...e, userId: activeUserId }));
            remoteData.expenses.forEach((e) => mergedExpensesMap.set(e.id, { ...e, userId: activeUserId }));
            const mergedExpenses = Array.from(mergedExpensesMap.values());

            const mergedGroupsMap = new Map<string, InstallmentGroup>();
            cached.installmentGroups.forEach((g) => mergedGroupsMap.set(g.id, { ...g, userId: activeUserId }));
            remoteData.installmentGroups.forEach((g) => mergedGroupsMap.set(g.id, { ...g, userId: activeUserId }));
            const mergedGroups = Array.from(mergedGroupsMap.values());

            const mergedRecMap = new Map<string, RecurringTemplate>();
            cached.recurringTemplates.forEach((r) => mergedRecMap.set(r.id, { ...r, userId: activeUserId }));
            remoteData.recurringTemplates.forEach((r) => mergedRecMap.set(r.id, { ...r, userId: activeUserId }));
            const mergedRec = Array.from(mergedRecMap.values());

            const activeSettings =
              remoteData.settings && remoteData.settings.monthlyIncome > 0
                ? { ...remoteData.settings, userId: activeUserId }
                : { ...cached.settings, userId: activeUserId };

            setExpenses(mergedExpenses);
            saveExpenses(mergedExpenses, activeUserId);
            setInstallmentGroups(mergedGroups);
            saveInstallments(mergedGroups, activeUserId);
            setRecurringTemplates(mergedRec);
            saveRecurring(mergedRec, activeUserId);
            setSettings(activeSettings);
            saveSettings(activeSettings, activeUserId);

            // Upload any local data that wasn't on the cloud yet for this user
            if (
              mergedExpenses.length > remoteData.expenses.length ||
              mergedGroups.length > remoteData.installmentGroups.length ||
              mergedRec.length > remoteData.recurringTemplates.length
            ) {
              await syncAllDataToFirestore(activeUserId, {
                expenses: mergedExpenses,
                installmentGroups: mergedGroups,
                recurringTemplates: mergedRec,
                settings: activeSettings,
              });
            }

            // Realtime listener strictly scoped to activeUserId
            unsubscribeFirestore = subscribeToUserData(activeUserId, {
              onExpenses: (firestoreExpenses) => {
                setExpenses(firestoreExpenses);
                saveExpenses(firestoreExpenses, activeUserId);
              },
              onInstallments: (firestoreGroups) => {
                setInstallmentGroups(firestoreGroups);
                saveInstallments(firestoreGroups, activeUserId);
              },
              onRecurring: (firestoreTemplates) => {
                setRecurringTemplates(firestoreTemplates);
                saveRecurring(firestoreTemplates, activeUserId);
              },
              onSettings: (firestoreSettings) => {
                if (firestoreSettings.monthlyIncome > 0) {
                  setSettings(firestoreSettings);
                  saveSettings(firestoreSettings, activeUserId);
                }
              },
            });
          } catch (err) {
            console.error(`Firestore listener setup error for user ${activeUserId}:`, err);
          }
        }
      })
      .catch((err) => {
        console.error('Firebase connection error:', err);
      });

    return () => {
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }
    };
  }, [isUnlocked, activeUserId]);

  // Force sync / save all data directly to Firebase
  const handleForceSyncFirebase = async () => {
    try {
      await syncAllDataToFirestore(activeUserId, {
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
      recurringTemplates,
      activeUserId
    );
    if (newExpenses.length > 0) {
      setExpenses(allExpenses);
      saveExpenses(allExpenses, activeUserId);
      batchUpdateExpensesInFirestore(activeUserId, newExpenses);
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
      recurringTemplates,
      activeUserId
    );
    if (newExpenses.length > 0) {
      setExpenses(allExpenses);
      saveExpenses(allExpenses, activeUserId);
      batchUpdateExpensesInFirestore(activeUserId, newExpenses);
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
          userId: activeUserId,
          status: nextStatus as 'paid' | 'pending',
          paidAt: nextStatus === 'paid' ? todayStr : null,
          updatedAt: new Date().toISOString(),
        };
        return targetUpdatedExp;
      }
      return exp;
    });

    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses, activeUserId);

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
            userId: activeUserId,
            paidInstallments: paidCount,
            status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
          };
          affectedGroups.push(updatedG);
          return updatedG;
        }
        return g;
      });
      setInstallmentGroups(updatedGroups);
      saveInstallments(updatedGroups, activeUserId);
    }

    if (targetUpdatedExp) {
      saveExpenseToFirestore(activeUserId, targetUpdatedExp);
      if (affectedGroups.length > 0) {
        batchUpdateExpensesInFirestore(activeUserId, [], affectedGroups);
      }
    }

    if (toggledToPaid) {
      if (targetUpdatedExp) {
        notifyBillPaid({
          description: targetUpdatedExp.description,
          amount: targetUpdatedExp.amount,
        });
      }
      toast.success('Dívida quitada com sucesso!', { icon: '🎉' });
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
          userId: activeUserId,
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
    saveExpenses(updatedExpenses, activeUserId);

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
            userId: activeUserId,
            paidInstallments: paidCount,
            status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
          };
          updatedGroupsList.push(uGroup);
          return uGroup;
        }
        return g;
      });
      setInstallmentGroups(updatedGroups);
      saveInstallments(updatedGroups, activeUserId);
    }

    if (changedExpenses.length > 0) {
      batchUpdateExpensesInFirestore(activeUserId, changedExpenses, updatedGroupsList);
      const totalAmount = changedExpenses.reduce((sum, item) => sum + item.amount, 0);
      notifyBillPaid({
        description: `${changedExpenses.length} contas selecionadas`,
        amount: totalAmount,
      });
    }

    toast.success(`${changedExpenses.length} contas quitadas com sucesso!`, { icon: '🎉' });
  };

  // 3. Save Single Expense
  const handleSaveSingle = (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newExp: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: activeUserId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    saveExpenses(updated, activeUserId);

    saveExpenseToFirestore(activeUserId, newExp);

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
    icon?: string;
    iconBg?: string;
  }) => {
    const { group, expenses: newInstallmentExpenses } = createInstallmentPurchase(params, activeUserId);

    const updatedGroups = [group, ...installmentGroups];
    const updatedExpenses = [...newInstallmentExpenses, ...expenses];

    setInstallmentGroups(updatedGroups);
    setExpenses(updatedExpenses);

    saveInstallments(updatedGroups, activeUserId);
    saveExpenses(updatedExpenses, activeUserId);

    saveInstallmentGroupToFirestore(activeUserId, group, newInstallmentExpenses);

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
    icon?: string;
    iconBg?: string;
  }) => {
    const newTemplate: RecurringTemplate = {
      id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: activeUserId,
      title: params.title,
      amount: params.amount,
      dueDay: params.dueDay,
      category: params.category,
      paymentMethod: params.paymentMethod,
      active: true,
      notes: params.notes,
      icon: params.icon,
      iconBg: params.iconBg,
      createdAt: new Date().toISOString(),
    };

    const updatedTemplates = [newTemplate, ...recurringTemplates];
    setRecurringTemplates(updatedTemplates);
    saveRecurring(updatedTemplates, activeUserId);

    saveRecurringTemplateToFirestore(activeUserId, newTemplate);

    const { newExpenses, allExpenses } = ensureRecurringForMonth(
      currentMonthKey,
      expenses,
      updatedTemplates,
      activeUserId
    );
    setExpenses(allExpenses);
    saveExpenses(allExpenses, activeUserId);

    if (newExpenses.length > 0) {
      batchUpdateExpensesInFirestore(activeUserId, newExpenses);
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

  // 6. Update Existing Expense with comprehensive installment editing support
  const handleUpdateExpense = (
    updatedExpense: Expense,
    options: ExpenseUpdateOptions = { updateAllInstallments: true }
  ) => {
    const scopedExp: Expense = { ...updatedExpense, userId: activeUserId };

    // Process all installment changes (amounts, total count, current index, conversions)
    const result = updateExpenseWithInstallmentLogic(
      scopedExp,
      expenses,
      installmentGroups,
      options,
      activeUserId
    );

    setExpenses(result.updatedExpenses);
    setInstallmentGroups(result.updatedGroups);
    saveExpenses(result.updatedExpenses, activeUserId);
    saveInstallments(result.updatedGroups, activeUserId);

    // Sync to Firestore: upload modified items and clean up deleted items
    const changedExpenses = result.updatedExpenses.filter((e) => {
      const orig = expenses.find((o) => o.id === e.id);
      return !orig || JSON.stringify(orig) !== JSON.stringify(e);
    });

    batchUpdateExpensesInFirestore(
      activeUserId,
      changedExpenses,
      result.updatedGroups,
      result.deletedExpenseIds,
      result.deletedGroupIds
    );

    toast.success(result.message || 'Dívida atualizada com sucesso!');
  };

  // 7. Request Delete Expense (Opens dedicated confirmation modal)
  const handleDeleteExpense = (id: string) => {
    const target = expenses.find((e) => e.id === id);
    if (!target) return;
    setDeletingExpense(target);
  };

  // 7A. Delete ONLY this month's installment (Keeps all other months intact)
  const handleDeleteOnlyThisMonth = (expenseId: string) => {
    const target = expenses.find((e) => e.id === expenseId);
    if (!target) return;

    const updated = expenses.filter((e) => e.id !== expenseId);
    setExpenses(updated);
    saveExpenses(updated, activeUserId);

    const gId = target.installmentDetails?.installmentId;
    if (gId) {
      const remainingSisterExpenses = updated.filter(
        (e) => e.type === 'installment' && e.installmentDetails?.installmentId === gId
      );

      if (remainingSisterExpenses.length === 0) {
        // No remaining installments in this group! Clean up group completely to avoid orphan records
        const updatedGroups = installmentGroups.filter((g) => g.id !== gId);
        setInstallmentGroups(updatedGroups);
        saveInstallments(updatedGroups, activeUserId);
        deleteInstallmentGroupFromFirestore(activeUserId, gId, [expenseId]);
      } else {
        // Recalculate group paid installments with remaining expenses
        const paidCount = remainingSisterExpenses.filter((e) => e.status === 'paid').length;
        let updatedGroup: InstallmentGroup | undefined;
        const updatedGroups = installmentGroups.map((g) => {
          if (g.id === gId) {
            const ug = {
              ...g,
              userId: activeUserId,
              paidInstallments: paidCount,
              status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
            };
            updatedGroup = ug;
            return ug;
          }
          return g;
        });
        setInstallmentGroups(updatedGroups);
        saveInstallments(updatedGroups, activeUserId);

        deleteExpenseFromFirestore(activeUserId, expenseId);
        if (updatedGroup) {
          batchUpdateExpensesInFirestore(activeUserId, [], [updatedGroup]);
        }
      }
    } else {
      deleteExpenseFromFirestore(activeUserId, expenseId);
    }

    toast.success('Parcela deste mês excluída com sucesso.');
  };

  // 7B. Delete ALL installments in the group permanently (past, current and future months)
  const handleDeleteAllInstallments = (
    groupId: string,
    associatedExpenseIds: string[]
  ) => {
    const idSet = new Set(associatedExpenseIds);
    const updatedExpenses = expenses.filter(
      (e) =>
        !idSet.has(e.id) &&
        !(e.type === 'installment' && e.installmentDetails?.installmentId === groupId)
    );
    const updatedGroups = installmentGroups.filter((g) => g.id !== groupId);

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    deleteInstallmentGroupFromFirestore(activeUserId, groupId, associatedExpenseIds);

    toast.success('Parcelamento e todas as parcelas foram excluídos permanentemente.');
  };

  // 7C. Delete Regular Single Expense
  const handleDeleteSingleExpense = (expenseId: string) => {
    const updated = expenses.filter((e) => e.id !== expenseId);
    setExpenses(updated);
    saveExpenses(updated, activeUserId);
    deleteExpenseFromFirestore(activeUserId, expenseId);
    toast.success('Despesa excluída com sucesso.');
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
          userId: activeUserId,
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
          userId: activeUserId,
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
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    if (updatedNextToPay) {
      batchUpdateExpensesInFirestore(
        activeUserId,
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
          userId: activeUserId,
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
          userId: activeUserId,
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
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    if (changedExpenses.length > 0) {
      batchUpdateExpensesInFirestore(
        activeUserId,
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
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    deleteInstallmentGroupFromFirestore(activeUserId, groupId, associatedIds);

    toast.success('Parcelamento e todas as parcelas foram removidos.');
  };

  // 10B. Batch Pay Multiple Selected Expenses (Calculadora de dívidas)
  const handleBatchPay = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const idSet = new Set(ids);
    const changedExpenses: Expense[] = [];

    const updatedExpenses = expenses.map((e) => {
      if (idSet.has(e.id)) {
        const updated = {
          ...e,
          userId: activeUserId,
          status: 'paid' as const,
          paidAt: todayStr,
          updatedAt: new Date().toISOString(),
        };
        changedExpenses.push(updated);
        return updated;
      }
      return e;
    });

    // Re-calculate installment groups for any updated installments
    const groupIdsToUpdate = new Set<string>();
    changedExpenses.forEach((e) => {
      if (e.type === 'installment' && e.installmentDetails?.installmentId) {
        groupIdsToUpdate.add(e.installmentDetails.installmentId);
      }
    });

    const updatedGroups = installmentGroups.map((g) => {
      if (groupIdsToUpdate.has(g.id)) {
        const gExpenses = updatedExpenses.filter(
          (e) => e.type === 'installment' && e.installmentDetails?.installmentId === g.id
        );
        const paidCount = gExpenses.filter((e) => e.status === 'paid').length;
        return {
          ...g,
          userId: activeUserId,
          paidInstallments: paidCount,
          status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
        };
      }
      return g;
    });

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    if (changedExpenses.length > 0) {
      batchUpdateExpensesInFirestore(
        activeUserId,
        changedExpenses,
        updatedGroups.filter((g) => groupIdsToUpdate.has(g.id))
      );
    }

    const totalPaid = changedExpenses.reduce((sum, e) => sum + e.amount, 0);
    toast.success(`${changedExpenses.length} dívida(s) quitada(s) com sucesso! Total: ${formatBRL(totalPaid)}`, {
      icon: '✅',
    });
  };

  // 10C. Batch Delete Multiple Selected Expenses
  const handleBatchDelete = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const idSet = new Set(ids);
    const targets = expenses.filter((e) => idSet.has(e.id));
    const updatedExpenses = expenses.filter((e) => !idSet.has(e.id));

    // Cleanup associated installment groups if needed
    const affectedGroupIds = new Set<string>();
    targets.forEach((t) => {
      if (t.type === 'installment' && t.installmentDetails?.installmentId) {
        affectedGroupIds.add(t.installmentDetails.installmentId);
      }
    });

    let updatedGroups = [...installmentGroups];
    affectedGroupIds.forEach((gId) => {
      const remainingSister = updatedExpenses.filter(
        (e) => e.type === 'installment' && e.installmentDetails?.installmentId === gId
      );
      if (remainingSister.length === 0) {
        updatedGroups = updatedGroups.filter((g) => g.id !== gId);
        deleteInstallmentGroupFromFirestore(activeUserId, gId, ids);
      } else {
        const paidCount = remainingSister.filter((e) => e.status === 'paid').length;
        updatedGroups = updatedGroups.map((g) => {
          if (g.id === gId) {
            return {
              ...g,
              userId: activeUserId,
              paidInstallments: paidCount,
              status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
            };
          }
          return g;
        });
      }
    });

    setExpenses(updatedExpenses);
    setInstallmentGroups(updatedGroups);
    saveExpenses(updatedExpenses, activeUserId);
    saveInstallments(updatedGroups, activeUserId);

    ids.forEach((id) => deleteExpenseFromFirestore(activeUserId, id));

    toast.success(`${ids.length} dívida(s) excluída(s) permanentemente.`, {
      icon: '🗑️',
    });
  };

  // 11. Recurring Toggle & Delete
  const handleToggleRecurringActive = (id: string) => {
    let updatedTemplate: RecurringTemplate | undefined;
    const updated = recurringTemplates.map((t) => {
      if (t.id === id) {
        const ut = { ...t, userId: activeUserId, active: !t.active };
        updatedTemplate = ut;
        return ut;
      }
      return t;
    });
    setRecurringTemplates(updated);
    saveRecurring(updated, activeUserId);

    if (updatedTemplate) {
      saveRecurringTemplateToFirestore(activeUserId, updatedTemplate);
    }

    toast.success('Status da recorrência atualizado.');
  };

  const handleDeleteRecurringTemplate = (id: string) => {
    const updated = recurringTemplates.filter((t) => t.id !== id);
    setRecurringTemplates(updated);
    saveRecurring(updated, activeUserId);

    deleteRecurringTemplateFromFirestore(activeUserId, id);

    toast.success('Conta fixa removida.');
  };

  // 12. Income and Settings Update
  const handleUpdateIncome = (newIncome: number) => {
    const updated = { ...settings, userId: activeUserId, monthlyIncome: newIncome };
    setSettings(updated);
    saveSettings(updated, activeUserId);

    saveSettingsToFirestore(activeUserId, updated);

    toast.success(`Renda atualizada para ${formatBRL(newIncome)}`);
  };

  const handleSaveSettings = (newSettings: UserFinancialSettings) => {
    const scopedSettings = { ...newSettings, userId: activeUserId };
    setSettings(scopedSettings);
    saveSettings(scopedSettings, activeUserId);

    saveSettingsToFirestore(activeUserId, scopedSettings);

    toast.success('Preferências salvas com sucesso!');
  };

  // 13. Export & Import
  const handleExportCSV = () => {
    exportMonthToCSV(currentMonthKey, expenses);
    toast.success(`Planilha CSV de ${currentMonthKey} exportada!`);
  };

  const handleExportBackup = () => {
    exportFullBackupJSON(
      {
        expenses,
        installmentGroups,
        recurringTemplates,
        settings,
      },
      activeUserId
    );
    toast.success('Backup JSON completo baixado com sucesso!');
  };

  const handleImportBackup = (content: string) => {
    const result = importBackupJSON(content, activeUserId);
    if (result.success && result.data) {
      setExpenses(result.data.expenses);
      setInstallmentGroups(result.data.installmentGroups);
      setRecurringTemplates(result.data.recurringTemplates);
      setSettings(result.data.settings);

      batchUpdateExpensesInFirestore(activeUserId, result.data.expenses, result.data.installmentGroups);
      saveSettingsToFirestore(activeUserId, result.data.settings);
      for (const t of result.data.recurringTemplates) {
        saveRecurringTemplateToFirestore(activeUserId, t);
      }

      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleClearAll = async () => {
    clearUserData(activeUserId);
    setExpenses([]);
    setInstallmentGroups([]);
    setRecurringTemplates([]);
    setSettings({ ...DEFAULT_SETTINGS, userId: activeUserId });

    await clearAllUserDataFromFirestore(activeUserId);

    toast.success('Todos os dados da sua conta foram zerados com sucesso.');
  };

  // Lock the app screen with 6-digit PIN and completely wipe memory state
  const handleLockApp = () => {
    setSessionUnlocked(false);
    saveSession({ isUnlocked: false, isAdmin: false, user: undefined });
    setIsUnlocked(false);
    setCurrentAuthUser(null);
    setExpenses([]);
    setInstallmentGroups([]);
    setRecurringTemplates([]);
    setSettings(DEFAULT_SETTINGS);
    toast('Sessão encerrada com segurança.', { icon: '🔒' });
  };

  // Pending approval requests counter for admin notifications
  const pendingRequestsCount = useMemo(() => {
    return accountRequests.filter((r) => r.status === 'pending').length;
  }, [accountRequests]);

  // Current month expenses filter
  const monthExpenses = useMemo(() => {
    return expenses.filter((e) => e.monthKey === currentMonthKey);
  }, [expenses, currentMonthKey]);

  // Totals calculations for the hero card
  const totalExpenses = useMemo(() => {
    return monthExpenses.reduce((sum, item) => sum + item.amount, 0);
  }, [monthExpenses]);

  const paidTotal = useMemo(() => {
    return monthExpenses.filter((e) => e.status === 'paid').reduce((sum, item) => sum + item.amount, 0);
  }, [monthExpenses]);

  const pendingTotal = useMemo(() => {
    return monthExpenses.filter((e) => e.status === 'pending').reduce((sum, item) => sum + item.amount, 0);
  }, [monthExpenses]);

  const [filterStatusOverride, setFilterStatusOverride] = useState<FilterStatus | null>(null);

  // Native Android Back Button handler: close open modals before minimizing app
  useEffect(() => {
    return registerAndroidBackButton(() => {
      if (isAppInfoOpen) {
        setIsAppInfoOpen(false);
        return true;
      }
      if (isWhatsNewOpen) {
        setIsWhatsNewOpen(false);
        return true;
      }
      if (deletingExpense) {
        setDeletingExpense(null);
        return true;
      }
      if (isExpenseModalOpen) {
        setIsExpenseModalOpen(false);
        setEditingExpense(null);
        return true;
      }
      if (isSettingsModalOpen) {
        setIsSettingsModalOpen(false);
        return true;
      }
      if (isApprovalPanelOpen) {
        setIsApprovalPanelOpen(false);
        return true;
      }
      if (isRemindersModalOpen) {
        setIsRemindersModalOpen(false);
        return true;
      }
      if (activeTab !== 'overview') {
        setActiveTab('overview');
        return true;
      }
      return false;
    });
  }, [
    isAppInfoOpen,
    isWhatsNewOpen,
    deletingExpense,
    isExpenseModalOpen,
    isSettingsModalOpen,
    isApprovalPanelOpen,
    isRemindersModalOpen,
    activeTab,
  ]);

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-800 flex flex-col selection:bg-purple-600 selection:text-white pb-24 sm:pb-28">
      {!isUnlocked ? (
        <PinLockScreen
          onUnlocked={(adminMode = false, user) => {
            const isAdm = !!adminMode;
            const authUser = user || (isAdm ? { id: 'admin', name: 'Lucas Alencar', whatsapp: ADMIN_TI_WHATSAPP } : null);
            setIsAdmin(isAdm);
            setCurrentAuthUser(authUser);
            setIsUnlocked(true);
          }}
          onResetAllData={handleClearAll}
        />
      ) : (
        <>
          {/* Main Container - Full Width Layout */}
          <div className="w-full max-w-full px-3 sm:px-6 lg:px-8 py-2 space-y-4">
            {/* Top Header: Olá, Gabriel + Options + Tabs (Despesas / Minhas contas) */}
            <FintechHeader
              currentAuthUser={currentAuthUser}
              isAdmin={isAdmin}
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
                setFilterStatusOverride(null);
              }}
              pendingRequestsCount={pendingRequestsCount}
              dueRemindersCount={remindersData.totalUpcomingCount}
              isFirebaseConnected={isFirebaseConnected}
              hideValues={hideValues}
              onToggleHideValues={handleToggleHideValues}
              onOpenReminders={() => setIsRemindersModalOpen(true)}
              onOpenApprovals={() => setIsApprovalPanelOpen(true)}
              onOpenSettings={() => setIsSettingsModalOpen(true)}
              onOpenAppInfo={() => setIsAppInfoOpen(true)}
              onLockApp={handleLockApp}
            />

            {/* Automatic App Update Available Banner */}
            {appUpdateInfo?.hasUpdate && !isUpdateBannerDismissed && (
              <div className="rounded-2xl bg-gradient-to-r from-[#5b21b6] to-[#6332ec] text-white px-3.5 py-2.5 shadow-md shadow-purple-600/20 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight">
                    Nova atualização disponível (v{appUpdateInfo.latestVersion})
                  </p>
                  <p className="text-[11px] text-purple-100 truncate">
                    Toque para atualizar o app sem perder seus dados.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSettingsModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-[11px] transition-colors cursor-pointer"
                  >
                    Atualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsUpdateBannerDismissed(true)}
                    className="px-2 py-1.5 rounded-xl text-purple-200 hover:text-white text-xs font-bold cursor-pointer"
                    aria-label="Fechar aviso de atualização"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* 1. Purple Hero Card: Month dropdown, Circular 12% progress, Total previsto, Pago, A pagar, Limite mensal */}
            <FintechHeroCard
              currentMonthKey={currentMonthKey}
              onMonthChange={handleMonthChange}
              totalExpenses={totalExpenses}
              paidTotal={paidTotal}
              pendingTotal={pendingTotal}
              monthlyLimit={settings.monthlyIncome}
              onUpdateLimit={handleUpdateIncome}
              hideValues={hideValues}
              onToggleHideValues={handleToggleHideValues}
            />

            {/* 2. Main Content based on active tab */}
            {activeTab === 'overview' ? (
              <>
                {/* Card 1: ⚡ Captura automática / Contas do Mês com checkmark verde */}
                <FintechExpenseList
                  expenses={monthExpenses}
                  allExpenses={expenses}
                  installmentGroups={installmentGroups}
                  currentMonthKey={currentMonthKey}
                  onToggleStatus={handleToggleStatus}
                  onEdit={(exp) => {
                    setEditingExpense(exp);
                    setIsExpenseModalOpen(true);
                  }}
                  onDelete={handleDeleteExpense}
                  onBatchPay={handleBatchPay}
                  onBatchDelete={handleBatchDelete}
                  onOpenNewModal={() => {
                    setEditingExpense(null);
                    setIsExpenseModalOpen(true);
                  }}
                  filterStatusOverride={filterStatusOverride}
                  hideValues={hideValues}
                  onToggleHideValues={handleToggleHideValues}
                />

                {/* Card 2: ✨ Ping da IA - As parcelas vieram te visitar com badge de calendário OUT 01 */}
                <FintechAiInsightCard
                  expenses={monthExpenses}
                  currentMonthKey={currentMonthKey}
                  onFilterPending={() => setFilterStatusOverride('pending')}
                  onOpenCalendar={() => setActiveTab('calendar')}
                  hideValues={hideValues}
                  onToggleHideValues={handleToggleHideValues}
                />
              </>
            ) : (
              /* Tab 2: Minhas contas / Calendário de Vencimentos */
              <CalendarView
                currentMonthKey={currentMonthKey}
                expenses={expenses}
                onToggleStatus={handleToggleStatus}
                onMonthChange={handleMonthChange}
                onEdit={(exp) => {
                  setEditingExpense(exp);
                  setIsExpenseModalOpen(true);
                }}
                onDelete={handleDeleteExpense}
                hideValues={hideValues}
                onToggleHideValues={handleToggleHideValues}
              />
            )}
          </div>

          {/* Floating Action Button (+) and Frosted Bottom Navigation (Início, Gastos, Análises, Config) */}
          <FintechBottomNav
            activeTab={activeTab}
            onTabChange={(tab) => {
              setActiveTab(tab);
              setFilterStatusOverride(null);
            }}
            onOpenNewModal={() => {
              setEditingExpense(null);
              setIsExpenseModalOpen(true);
            }}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
          />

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
            onDeleteExpense={handleDeleteExpense}
            allExpenses={expenses}
            installmentGroups={installmentGroups}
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
            isAdmin={isAdmin}
            hideValues={hideValues}
            onToggleHideValues={handleToggleHideValues}
            onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
            onOpenAppInfo={() => setIsAppInfoOpen(true)}
            initialUpdateInfo={appUpdateInfo}
            onUpdateInfoChange={setAppUpdateInfo}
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
            hideValues={hideValues}
            onToggleHideValues={handleToggleHideValues}
          />

          {/* Modal de Confirmação e Escolha de Exclusão de Parcelas */}
          <DeleteInstallmentConfirmModal
            isOpen={Boolean(deletingExpense)}
            onClose={() => setDeletingExpense(null)}
            expense={deletingExpense}
            allExpenses={expenses}
            installmentGroups={installmentGroups}
            onDeleteOnlyThisMonth={handleDeleteOnlyThisMonth}
            onDeleteAllInstallments={handleDeleteAllInstallments}
            onDeleteSingleExpense={handleDeleteSingleExpense}
          />
        </>
      )}

      {/* What's New Updates Modal (Displays once on initial visit/update) */}
      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
        hideValues={hideValues}
        onToggleHideValues={handleToggleHideValues}
      />

      {/* App Info, Financial Tips & Quick Guide Modal */}
      <AppInfoModal
        isOpen={isAppInfoOpen}
        onClose={() => setIsAppInfoOpen(false)}
        onOpenUpdates={() => setIsSettingsModalOpen(true)}
      />

      {/* Automatic Update Prompt Pop-up (Triggers on open, resume, or live in real time) */}
      <AppUpdatePromptModal
        updateInfo={appUpdateInfo}
        isOpen={Boolean(
          appUpdateInfo?.hasUpdate &&
          dismissedUpdateVersion !== appUpdateInfo.latestVersion
        )}
        onDismiss={() => {
          if (appUpdateInfo?.latestVersion) {
            setDismissedUpdateVersion(appUpdateInfo.latestVersion);
          }
        }}
      />

      <NotificationPermissionPrompt />
    </div>
  );
}
