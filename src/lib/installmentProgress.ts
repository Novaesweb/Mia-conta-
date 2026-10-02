import { Expense, InstallmentGroup } from '../types';

export interface InstallmentProgressInfo {
  isInstallment: boolean;
  cleanTitle: string;
  currentInstallment: number; // 1 to totalInstallments
  totalInstallments: number;   // dynamic N
  paidCount: number;
  isFullyPaid: boolean;
  progressText: string;        // strictly "PARCELA_ATUAL/TOTAL" e.g. "1/7", "2/7", "7/7"
}

/**
 * Calculates dynamic installment progress strictly formatted as:
 * PARCELA ATUAL / TOTAL DE PARCELAS
 * - Left number = Parcela Atual (1..N)
 * - Right number = Total de Parcelas (N)
 */
export function getInstallmentProgressInfo(
  expense: Expense,
  allExpenses: Expense[] = [],
  groups: InstallmentGroup[] = []
): InstallmentProgressInfo {
  // Clean description removing any (X/Y) or X/Y suffix
  const cleanTitle = expense.description
    .replace(/\s*\(\d+\/\d+\)\s*$/, '')
    .replace(/\s*\d+\/\d+\s*$/, '')
    .trim();

  const isTypeInstallment = expense.type === 'installment';
  const matchPattern = expense.description.match(/\((\d+)\/(\d+)\)/);

  if (!isTypeInstallment && !matchPattern && !expense.installmentDetails?.installmentId) {
    return {
      isInstallment: false,
      cleanTitle: expense.description,
      currentInstallment: 1,
      totalInstallments: 1,
      paidCount: expense.status === 'paid' ? 1 : 0,
      isFullyPaid: expense.status === 'paid',
      progressText: '',
    };
  }

  const groupId = expense.installmentDetails?.installmentId;
  let totalInstallments = expense.installmentDetails?.totalInstallments || 0;
  let currentInstallment = expense.installmentDetails?.installmentNumber || 0;
  let paidCount = 0;

  if (groupId) {
    // Find all sister installments in the same group sorted by dueDate
    const groupExpenses = allExpenses
      .filter((e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId)
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

    if (groupExpenses.length > 0) {
      totalInstallments = Math.max(totalInstallments, groupExpenses.length);
      paidCount = groupExpenses.filter((e) => e.status === 'paid').length;

      // If current installment number wasn't directly assigned, compute index based on due date position
      if (!currentInstallment) {
        const idx = groupExpenses.findIndex((e) => e.id === expense.id);
        currentInstallment = idx >= 0 ? idx + 1 : 1;
      }
    } else {
      const grp = groups.find((g) => g.id === groupId);
      if (grp) {
        totalInstallments = grp.totalInstallments;
        paidCount = grp.paidInstallments;
      }
    }
  } else if (matchPattern) {
    currentInstallment = parseInt(matchPattern[1], 10) || 1;
    totalInstallments = parseInt(matchPattern[2], 10) || 1;

    // Search sisters by title
    const sisters = allExpenses
      .filter((e) => {
        const sClean = e.description
          .replace(/\s*\(\d+\/\d+\)\s*$/, '')
          .replace(/\s*\d+\/\d+\s*$/, '')
          .trim();
        return sClean.toLowerCase() === cleanTitle.toLowerCase();
      })
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

    if (sisters.length > 0) {
      totalInstallments = Math.max(totalInstallments, sisters.length);
      paidCount = sisters.filter((e) => e.status === 'paid').length;
    } else {
      paidCount = expense.status === 'paid' ? 1 : 0;
    }
  }

  if (totalInstallments <= 0) totalInstallments = 1;
  if (currentInstallment <= 0) currentInstallment = 1;
  if (currentInstallment > totalInstallments) currentInstallment = totalInstallments;

  const isFullyPaid = paidCount >= totalInstallments && totalInstallments > 0;

  return {
    isInstallment: true,
    cleanTitle: cleanTitle || expense.description,
    currentInstallment,
    totalInstallments,
    paidCount,
    isFullyPaid,
    progressText: `${currentInstallment}/${totalInstallments}`,
  };
}

/**
 * Formats group progress dynamically as PARCELA ATUAL / TOTAL DE PARCELAS
 */
export function getGroupProgressInfo(
  group: InstallmentGroup,
  allExpenses: Expense[] = []
): {
  currentInstallment: number;
  totalInstallments: number;
  paidCount: number;
  isFullyPaid: boolean;
  progressText: string;
} {
  const groupExpenses = allExpenses
    .filter((e) => e.type === 'installment' && e.installmentDetails?.installmentId === group.id)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const totalInstallments =
    groupExpenses.length > 0 ? groupExpenses.length : group.totalInstallments || 1;

  const paidCount =
    groupExpenses.length > 0
      ? groupExpenses.filter((e) => e.status === 'paid').length
      : group.paidInstallments || 0;

  const isFullyPaid = paidCount >= totalInstallments;
  // Current active installment is the next unpaid installment, or total if completed
  const currentInstallment = isFullyPaid
    ? totalInstallments
    : Math.min(totalInstallments, paidCount + 1);

  return {
    currentInstallment,
    totalInstallments,
    paidCount,
    isFullyPaid,
    progressText: `${currentInstallment}/${totalInstallments}`,
  };
}
