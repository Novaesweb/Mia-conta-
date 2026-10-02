import { Expense, InstallmentGroup, RecurringTemplate, UserFinancialSettings } from '../types';
import { formatISODateToBR } from './constants';

export const EXPENSES_KEY = 'contas_em_dia_expenses_v3';
export const INSTALLMENTS_KEY = 'contas_em_dia_installments_v3';
export const RECURRING_KEY = 'contas_em_dia_recurring_v3';
export const SETTINGS_KEY = 'contas_em_dia_settings_v3';

export const DEFAULT_SETTINGS: UserFinancialSettings = {
  monthlyIncome: 0,
  currency: 'BRL',
  phraseIntervalSeconds: 60,
  showMotivationalBanner: true,
};

// Clean and validate stored data from primary cache
export function loadStoredData(): {
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings;
} {
  try {
    let expenses: Expense[] = [];
    let installmentGroups: InstallmentGroup[] = [];
    let recurringTemplates: RecurringTemplate[] = [];
    let settings: UserFinancialSettings = { ...DEFAULT_SETTINGS };

    // Load expenses
    const rawExpenses = localStorage.getItem(EXPENSES_KEY);
    if (rawExpenses) {
      try {
        const parsed = JSON.parse(rawExpenses);
        if (Array.isArray(parsed)) {
          expenses = parsed.map((item) => ({
            ...item,
            amount: typeof item.amount === 'number' ? item.amount : parseFloat(item.amount) || 0,
            monthKey: item.dueDate ? item.dueDate.substring(0, 7) : item.monthKey || new Date().toISOString().substring(0, 7),
            status: item.status === 'paid' ? 'paid' : 'pending',
          }));
        }
      } catch {
        // ignore
      }
    }

    // Load installments
    const rawInstallments = localStorage.getItem(INSTALLMENTS_KEY);
    if (rawInstallments) {
      try {
        const parsed = JSON.parse(rawInstallments);
        if (Array.isArray(parsed)) {
          installmentGroups = parsed;
        }
      } catch {
        // ignore
      }
    }

    // Load recurring templates
    const rawRecurring = localStorage.getItem(RECURRING_KEY);
    if (rawRecurring) {
      try {
        const parsed = JSON.parse(rawRecurring);
        if (Array.isArray(parsed)) {
          recurringTemplates = parsed;
        }
      } catch {
        // ignore
      }
    }

    // Load settings
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    if (rawSettings) {
      try {
        const parsed = JSON.parse(rawSettings);
        settings = { ...DEFAULT_SETTINGS, ...parsed };
      } catch {
        // ignore
      }
    }

    return {
      expenses,
      installmentGroups,
      recurringTemplates,
      settings,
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

// Strictly calculate target date by adding months while preserving the exact day (e.g. 2026-09-26 -> 2026-10-26 -> 2026-11-26)
export function addMonthsToDate(dateStr: string, monthsToAdd: number): string {
  if (!dateStr) {
    const d = new Date();
    dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-12
  const day = parseInt(dayStr, 10);

  // Target year and month
  const totalMonths = (month - 1) + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1; // 1-12

  // Total days in target month
  const daysInTargetMonth = new Date(targetYear, targetMonth, 0).getDate();
  const safeDay = Math.min(day, daysInTargetMonth);

  const mm = String(targetMonth).padStart(2, '0');
  const dd = String(safeDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.substring(0, 7);
}

// Helper to create installment purchase with guaranteed distribution across months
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
  icon?: string;
  iconBg?: string;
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
    icon: params.icon,
    iconBg: params.iconBg,
    status: params.firstPaid && params.installmentsCount === 1 ? 'completed' : 'active',
  };

  const expenses: Expense[] = [];

  for (let i = 1; i <= params.installmentsCount; i++) {
    // Parcela 1: firstDueDate (Month 1)
    // Parcela 2: firstDueDate + 1 month (Month 2)
    // Parcela 3: firstDueDate + 2 months (Month 3)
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
      icon: params.icon,
      iconBg: params.iconBg,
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
        icon: template.icon,
        iconBg: template.iconBg,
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

// Clear all data completely
export function clearAllLocalData() {
  localStorage.removeItem(EXPENSES_KEY);
  localStorage.removeItem(INSTALLMENTS_KEY);
  localStorage.removeItem(RECURRING_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  
  // Also clean old legacy test keys
  const oldKeys = [
    'contas_em_dia_expenses_v2',
    'contas_em_dia_expenses_v1',
    'contas_em_dia_expenses',
    'expenses',
    'contas_expenses',
    'financial_expenses',
    'contas_em_dia_data',
    'contas_em_dia_installments_v2',
    'contas_em_dia_installments_v1',
    'contas_em_dia_installments',
    'installmentGroups',
    'installments',
    'contas_em_dia_recurring_v2',
    'contas_em_dia_recurring_v1',
    'contas_em_dia_recurring',
    'recurringTemplates',
    'recurring',
    'contas_em_dia_settings_v2',
  ];
  for (const k of oldKeys) {
    localStorage.removeItem(k);
  }

  return {
    expenses: [],
    installmentGroups: [],
    recurringTemplates: [],
    settings: DEFAULT_SETTINGS,
  };
}
