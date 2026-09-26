import { Expense, InstallmentGroup, RecurringTemplate, UserFinancialSettings } from '../types';
import { formatISODateToBR } from './constants';

const EXPENSES_KEY = 'contas_em_dia_expenses_v3';
const INSTALLMENTS_KEY = 'contas_em_dia_installments_v3';
const RECURRING_KEY = 'contas_em_dia_recurring_v3';
const SETTINGS_KEY = 'contas_em_dia_settings_v3';

export const DEFAULT_SETTINGS: UserFinancialSettings = {
  monthlyIncome: 0,
  currency: 'BRL',
  phraseIntervalSeconds: 60,
  showMotivationalBanner: true,
};

// Safe storage keys to search for recovering past data
const KNOWN_EXPENSES_KEYS = [
  'contas_em_dia_expenses_v3',
  'contas_em_dia_expenses_v2',
  'contas_em_dia_expenses_v1',
  'contas_em_dia_expenses',
  'expenses',
  'contas_expenses',
  'financial_expenses',
  'contas_em_dia_data',
];

const KNOWN_INSTALLMENT_KEYS = [
  'contas_em_dia_installments_v3',
  'contas_em_dia_installments_v2',
  'contas_em_dia_installments_v1',
  'contas_em_dia_installments',
  'installmentGroups',
  'installments',
];

const KNOWN_RECURRING_KEYS = [
  'contas_em_dia_recurring_v3',
  'contas_em_dia_recurring_v2',
  'contas_em_dia_recurring_v1',
  'contas_em_dia_recurring',
  'recurringTemplates',
  'recurring',
];

// Deep recovery and aggregation of all stored user data
export function loadStoredData(): {
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings;
} {
  try {
    const expenseMap = new Map<string, Expense>();
    const installmentMap = new Map<string, InstallmentGroup>();
    const recurringMap = new Map<string, RecurringTemplate>();
    let loadedSettings: UserFinancialSettings = { ...DEFAULT_SETTINGS };

    // 1. Recover expenses from all known keys
    for (const key of KNOWN_EXPENSES_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.expenses) ? parsed.expenses : [];
          for (const item of list) {
            if (item && (item.description || item.amount !== undefined)) {
              const id = item.id || `exp-recov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
              const monthKey = item.monthKey || (item.dueDate ? item.dueDate.substring(0, 7) : new Date().toISOString().substring(0, 7));
              
              if (!expenseMap.has(id)) {
                expenseMap.set(id, {
                  ...item,
                  id,
                  monthKey,
                  amount: typeof item.amount === 'number' ? item.amount : parseFloat(item.amount) || 0,
                  status: item.status === 'paid' ? 'paid' : 'pending',
                });
              }
            }
          }
        } catch {
          // ignore corrupted key
        }
      }
    }

    // 2. Recover installment groups from all known keys
    for (const key of KNOWN_INSTALLMENT_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.installmentGroups) ? parsed.installmentGroups : [];
          for (const item of list) {
            if (item && (item.title || item.totalAmount !== undefined)) {
              const id = item.id || `inst-recov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
              if (!installmentMap.has(id)) {
                installmentMap.set(id, {
                  ...item,
                  id,
                });
              }
            }
          }
        } catch {
          // ignore
        }
      }
    }

    // 3. Recover recurring templates from all known keys
    for (const key of KNOWN_RECURRING_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.recurringTemplates) ? parsed.recurringTemplates : [];
          for (const item of list) {
            if (item && (item.title || item.amount !== undefined)) {
              const id = item.id || `rec-recov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
              if (!recurringMap.has(id)) {
                recurringMap.set(id, {
                  ...item,
                  id,
                });
              }
            }
          }
        } catch {
          // ignore
        }
      }
    }

    // 4. Recover settings
    const rawSettings = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem('contas_em_dia_settings_v2');
    if (rawSettings) {
      try {
        const parsed = JSON.parse(rawSettings);
        loadedSettings = { ...DEFAULT_SETTINGS, ...parsed };
      } catch {
        // ignore
      }
    }

    const expenses = Array.from(expenseMap.values());
    const installmentGroups = Array.from(installmentMap.values());
    const recurringTemplates = Array.from(recurringMap.values());

    // Consolidate back to primary v3 keys
    if (expenses.length > 0) saveExpenses(expenses);
    if (installmentGroups.length > 0) saveInstallments(installmentGroups);
    if (recurringTemplates.length > 0) saveRecurring(recurringTemplates);
    saveSettings(loadedSettings);

    return {
      expenses,
      installmentGroups,
      recurringTemplates,
      settings: loadedSettings,
    };
  } catch (err) {
    console.error('Error loading stored data:', err);
    return {
      expenses: [],
      installmentGroups: [],
      recurringTemplates: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function saveExpenses(expenses: Expense[]) {
  try {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
  } catch (e) {
    console.error('Failed to save expenses to localStorage', e);
  }
}

export function saveInstallments(groups: InstallmentGroup[]) {
  try {
    localStorage.setItem(INSTALLMENTS_KEY, JSON.stringify(groups));
  } catch (e) {
    console.error('Failed to save installments to localStorage', e);
  }
}

export function saveRecurring(templates: RecurringTemplate[]) {
  try {
    localStorage.setItem(RECURRING_KEY, JSON.stringify(templates));
  } catch (e) {
    console.error('Failed to save recurring templates to localStorage', e);
  }
}

export function saveSettings(settings: UserFinancialSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to localStorage', e);
  }
}

// Calculate target date by adding months while handling end-of-month dates (e.g. Jan 31 -> Feb 28)
export function addMonthsToDate(dateStr: string, monthsToAdd: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const targetDate = new Date(year, month - 1 + monthsToAdd, 1);
  
  const targetYear = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth();
  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  
  const finalDay = Math.min(day, daysInTargetMonth);
  const mm = String(targetMonth + 1).padStart(2, '0');
  const dd = String(finalDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.substring(0, 7);
}

// Helper to create installment purchase
export function createInstallmentPurchase(params: {
  title: string;
  category: Expense['category'];
  paymentMethod: Expense['paymentMethod'];
  totalAmount: number;
  installmentAmount: number;
  installmentsCount: number;
  firstDueDate: string;
  firstPaid: boolean;
  notes?: string;
}): { group: InstallmentGroup; expenses: Expense[] } {
  const groupId = `inst-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

  const lastDueDate = addMonthsToDate(params.firstDueDate, params.installmentsCount - 1);

  const group: InstallmentGroup = {
    id: groupId,
    title: params.title,
    category: params.category,
    paymentMethod: params.paymentMethod,
    totalAmount: params.totalAmount,
    installmentAmount: params.installmentAmount,
    totalInstallments: params.installmentsCount,
    paidInstallments: params.firstPaid ? 1 : 0,
    firstDueDate: params.firstDueDate,
    lastDueDate,
    createdAt: now,
    notes: params.notes,
    status: params.firstPaid && params.installmentsCount === 1 ? 'completed' : 'active',
  };

  const expenses: Expense[] = [];

  for (let i = 1; i <= params.installmentsCount; i++) {
    const dueDate = addMonthsToDate(params.firstDueDate, i - 1);
    const monthKey = getMonthKeyFromDate(dueDate);
    const isFirstAndPaid = i === 1 && params.firstPaid;

    expenses.push({
      id: `exp-${groupId}-${i}`,
      description: `${params.title} (${i}/${params.installmentsCount})`,
      amount: params.installmentAmount,
      dueDate,
      monthKey,
      category: params.category,
      paymentMethod: params.paymentMethod,
      status: isFirstAndPaid ? 'paid' : 'pending',
      paidAt: isFirstAndPaid ? todayStr : null,
      type: 'installment',
      installmentDetails: {
        installmentId: groupId,
        installmentNumber: i,
        totalInstallments: params.installmentsCount,
        totalPurchaseAmount: params.totalAmount,
      },
      notes: params.notes,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { group, expenses };
}

// Generate recurring accounts for a given month if not already present
export function ensureRecurringForMonth(
  monthKey: string,
  existingExpenses: Expense[],
  templates: RecurringTemplate[]
): { newExpenses: Expense[]; allExpenses: Expense[] } {
  if (!templates || templates.length === 0) {
    return { newExpenses: [], allExpenses: existingExpenses };
  }

  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1; // 0-indexed
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const now = new Date().toISOString();

  const newExpenses: Expense[] = [];
  const currentMonthExpenses = existingExpenses.filter((e) => e.monthKey === monthKey);

  for (const template of templates) {
    if (!template.active) continue;

    const alreadyExists = currentMonthExpenses.some(
      (e) => e.type === 'recurring' && e.recurringDetails?.recurringTemplateId === template.id
    );

    if (!alreadyExists) {
      const day = Math.min(template.dueDay, daysInMonth);
      const dayFormatted = String(day).padStart(2, '0');
      const dueDate = `${monthKey}-${dayFormatted}`;

      newExpenses.push({
        id: `rec-exp-${template.id}-${monthKey}`,
        description: template.title,
        amount: template.amount,
        dueDate,
        monthKey,
        category: template.category,
        paymentMethod: template.paymentMethod,
        status: 'pending',
        type: 'recurring',
        recurringDetails: {
          recurringTemplateId: template.id,
          isAutomatic: template.paymentMethod === 'Débito Automático',
        },
        notes: template.notes,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (newExpenses.length > 0) {
    const combined = [...existingExpenses, ...newExpenses];
    saveExpenses(combined);
    return { newExpenses, allExpenses: combined };
  }

  return { newExpenses: [], allExpenses: existingExpenses };
}

// Export data to CSV
export function exportMonthToCSV(monthKey: string, expenses: Expense[]) {
  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  
  const headers = ['Descrição', 'Valor (R$)', 'Vencimento', 'Categoria', 'Forma de Pagamento', 'Status', 'Data de Pagamento', 'Tipo', 'Observações'];
  
  const rows = monthExpenses.map((exp) => [
    `"${(exp.description || '').replace(/"/g, '""')}"`,
    `"${exp.amount.toFixed(2).replace('.', ',')}"`,
    `"${formatISODateToBR(exp.dueDate)}"`,
    `"${exp.category}"`,
    `"${exp.paymentMethod}"`,
    `"${exp.status === 'paid' ? 'Pago' : 'Pendente'}"`,
    `"${exp.paidAt ? formatISODateToBR(exp.paidAt) : ''}"`,
    `"${exp.type === 'installment' ? 'Parcelado' : exp.type === 'recurring' ? 'Fixa / Recorrente' : 'Conta Única'}"`,
    `"${(exp.notes || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `contas_em_dia_${monthKey}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Export complete backup to JSON
export function exportFullBackupJSON(data: {
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings;
}) {
  const exportPayload = {
    app: 'Contas em Dia',
    version: '3.0.0',
    exportedAt: new Date().toISOString(),
    data,
  };

  const jsonString = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
  const link = document.createElement('a');
  link.setAttribute('href', jsonString);
  link.setAttribute('download', `contas_em_dia_backup_${new Date().toISOString().substring(0, 10)}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Import backup from JSON
export function importBackupJSON(jsonContent: string): {
  success: boolean;
  message: string;
  data?: {
    expenses: Expense[];
    installmentGroups: InstallmentGroup[];
    recurringTemplates: RecurringTemplate[];
    settings: UserFinancialSettings;
  };
} {
  try {
    const parsed = JSON.parse(jsonContent);
    const data = parsed.data || parsed;

    if (!Array.isArray(data.expenses)) {
      return { success: false, message: 'Arquivo inválido: lista de despesas não encontrada.' };
    }

    const expenses: Expense[] = data.expenses;
    const installmentGroups: InstallmentGroup[] = Array.isArray(data.installmentGroups) ? data.installmentGroups : [];
    const recurringTemplates: RecurringTemplate[] = Array.isArray(data.recurringTemplates) ? data.recurringTemplates : [];
    const settings: UserFinancialSettings = data.settings ? { ...DEFAULT_SETTINGS, ...data.settings } : DEFAULT_SETTINGS;

    saveExpenses(expenses);
    saveInstallments(installmentGroups);
    saveRecurring(recurringTemplates);
    saveSettings(settings);

    return {
      success: true,
      message: `${expenses.length} contas e ${installmentGroups.length} parcelamentos importados com sucesso!`,
      data: { expenses, installmentGroups, recurringTemplates, settings },
    };
  } catch (e) {
    return { success: false, message: 'Falha ao processar arquivo JSON: ' + (e instanceof Error ? e.message : 'Erro desconhecido') };
  }
}

// Clear all data
export function clearAllLocalData() {
  for (const key of KNOWN_EXPENSES_KEYS) localStorage.removeItem(key);
  for (const key of KNOWN_INSTALLMENT_KEYS) localStorage.removeItem(key);
  for (const key of KNOWN_RECURRING_KEYS) localStorage.removeItem(key);
  localStorage.removeItem(SETTINGS_KEY);
  return {
    expenses: [],
    installmentGroups: [],
    recurringTemplates: [],
    settings: DEFAULT_SETTINGS,
  };
}
