import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { formatBRL } from './lib/constants';

export default function App() {
  // 6-digit PIN Lock Screen state
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isSessionUnlocked());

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

  // 1. Initial Load from Local Storage Cache
  useEffect(() => {
    const cached = loadStoredData();
    setExpenses(cached.expenses);
    setInstallmentGroups(cached.installmentGroups);
    setRecurringTemplates(cached.recurringTemplates);
    setSettings(cached.settings);
  }, []);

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

          const hasRemoteData =
            remoteData.expenses.length > 0 ||
            remoteData.installmentGroups.length > 0 ||
            remoteData.recurringTemplates.length > 0;

          const hasLocalData =
            cached.expenses.length > 0 ||
            cached.installmentGroups.length > 0 ||
            cached.recurringTemplates.length > 0;

          if (hasRemoteData) {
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
          } else if (hasLocalData) {
            // First cloud upload of previously local-only data
            await syncAllDataToFirestore(user.uid, cached);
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

    toast.success('Despesa cadastrada com sucesso!');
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

    toast.success(
      `Compra "${params.title}" parcelada em ${params.installmentsCount}x cadastrada e distribuída pelos próximos meses!`,
      { duration: 4000 }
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

    toast.success(`Conta fixa "${params.title}" adicionada com sucesso!`);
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

  // Lock the app screen with 6-digit PIN
  const handleLockApp = () => {
    setSessionUnlocked(false);
    setIsUnlocked(false);
    toast('Aplicativo bloqueado.', { icon: '🔒' });
  };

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
          onUnlocked={() => setIsUnlocked(true)}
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
      <header className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80 px-3 sm:px-6 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 shrink-0">
              <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                  Contas em Dia
                </span>
                <span className="hidden xs:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Gestão Pessoal
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-400 hidden sm:block">
                Contas do mês • Compras parceladas • Despesas fixas recorrentes
              </p>
            </div>
          </div>

          {/* User Quick Actions */}
          <div className="flex items-center gap-2">
            {/* Live Firebase Cloud indicator */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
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
              <span>{isFirebaseConnected ? 'Firebase Ativo' : 'Conectando...'}</span>
            </div>

            {/* Lock App Button (Replaces Google account login) */}
            <button
              type="button"
              onClick={handleLockApp}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm active:scale-95"
              title="Bloquear com código de 6 dígitos"
            >
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden xs:inline">Bloquear</span>
            </button>

            {/* Nova Conta Button */}
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setIsExpenseModalOpen(true);
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Nova Conta</span>
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              className="p-1.5 sm:p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
              title="Configurações e Backup"
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* 1. Motivational & Impact Banner (rotates every 1 minute) */}
        {settings.showMotivationalBanner && (
          <MotivationalTicker intervalSeconds={settings.phraseIntervalSeconds || 60} />
        )}

        {/* 2. Month Navigator (Past/Future, Selectors, Current Month) */}
        <MonthNavigator
          currentMonthKey={currentMonthKey}
          onMonthChange={handleMonthChange}
          pendingCount={monthExpenses.filter((e) => e.status === 'pending').length}
          overdueCount={monthExpenses.filter((e) => e.status === 'pending').length}
        />

        {/* 3. Real-time Indicators (Total, Pago, Pendente, Vencidas, Saldo Livre Previsto) */}
        <IndicatorsCards
          expenses={monthExpenses}
          monthlyIncome={settings.monthlyIncome}
          onUpdateIncome={handleUpdateIncome}
        />

        {/* 4. Navigation View Tabs (Overview, Meus Parcelamentos, Contas Fixas, Calendário, Relatórios) */}
        <div className="flex items-center border-b border-slate-800/80 gap-1 overflow-x-auto no-scrollbar pt-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-2 px-3 rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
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
      />
    </div>
  );
}
