import { Expense, InstallmentGroup, RecurringTemplate, UserFinancialSettings } from '../types';
import { formatBRL, formatISODateToBR } from './constants';

const EXPENSES_KEY = 'contas_em_dia_expenses_v3';
const INSTALLMENTS_KEY = 'contas_em_dia_installments_v3';
const RECURRING_KEY = 'contas_em_dia_recurring_v3';
const SETTINGS_KEY = 'contas_em_dia_settings_v3';
const DEMO_CLEARED_FLAG = 'contas_em_dia_demo_cleared_flag_v3';

export const DEFAULT_SETTINGS: UserFinancialSettings = {
  monthlyIncome: 0, // Renda mensal líquida inicial vazia
  currency: 'BRL',
  phraseIntervalSeconds: 60,
  showMotivationalBanner: true,
};

// Local storage accessors without ANY mock or demo data
export function loadStoredData(): {
  expenses: Expense[];
  installmentGroups: InstallmentGroup[];
  recurringTemplates: RecurringTemplate[];
  settings: UserFinancialSettings;
} {
  try {
    // One-time cleanup of old v2 demo keys if present
    if (!localStorage.getItem(DEMO_CLEARED_FLAG)) {
      localStorage.removeItem('contas_em_dia_expenses_v2');
      localStorage.removeItem('contas_em_dia_installments_v2');
      localStorage.removeItem('contas_em_dia_recurring_v2');
      localStorage.setItem(DEMO_CLEARED_FLAG, 'true');
    }

    const rawExpenses = localStorage.getItem(EXPENSES_KEY);
    const rawInstallments = localStorage.getItem(INSTALLMENTS_KEY);
    const rawRecurring = localStorage.getItem(RECURRING_KEY);
    const rawSettings = localStorage.getItem(SETTINGS_KEY);

    let parsedExpenses: Expense[] = rawExpenses ? JSON.parse(rawExpenses) : [];
    let parsedInstallments: InstallmentGroup[] = rawInstallments ? JSON.parse(rawInstallments) : [];
    let parsedRecurring: RecurringTemplate[] = rawRecurring ? JSON.parse(rawRecurring) : [];
    let parsedSettings: UserFinancialSettings = rawSettings ? { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) } : DEFAULT_SETTINGS;

    // Filter out any leftover demo IDs if someone had them
    parsedExpenses = parsedExpenses.filter(e => !e.id.includes('dell') && !e.id.includes('reforma') && !e.id.includes('aluguel-curr'));
    parsedInstallments = parsedInstallments.filter(g => !g.id.includes('dell') && !g.id.includes('reforma'));
    parsedRecurring = parsedRecurring.filter(r => !r.id.includes('aluguel') && !r.id.includes('internet') && !r.id.includes('condominio'));

    return {
      expenses: parsedExpenses,
      installmentGroups: parsedInstallments,
      recurringTemplates: parsedRecurring,
      settings: parsedSettings,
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
  
  // Find maximum days in target month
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

    // Check if this template already has an expense in this month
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

// Clear all data (reset completely empty)
export function clearAllLocalData() {
  saveExpenses([]);
  saveInstallments([]);
  saveRecurring([]);
  saveSettings(DEFAULT_SETTINGS);
  return {
    expenses: [],
    installmentGroups: [],
    recurringTemplates: [],
    settings: DEFAULT_SETTINGS,
  };
}
