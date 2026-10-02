import { Expense, InstallmentGroup } from '../types';

export interface InstallmentProgressInfo {
  isInstallment: boolean;
  cleanTitle: string;
  paidCount: number;
  remainingCount: number;
  totalInstallments: number;
  isFullyPaid: boolean;
  progressText: string; // e.g. "3/4" or "0/7" or "7/0"
}

/**
 * Calculates the exact installment progress according to the format:
 * [Pagas]/[Restantes]
 * - 1º número = parcelas já pagas
 * - 2º número = parcelas que ainda faltam
 */
export function getInstallmentProgressInfo(
  expense: Expense,
  allExpenses: Expense[] = [],
  groups: InstallmentGroup[] = []
): InstallmentProgressInfo {
  // Clean description removing (X/Y) or X/Y suffix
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
      paidCount: expense.status === 'paid' ? 1 : 0,
      remainingCount: expense.status === 'paid' ? 0 : 1,
      totalInstallments: 1,
      isFullyPaid: expense.status === 'paid',
      progressText: '',
    };
  }

  const groupId = expense.installmentDetails?.installmentId;
  let totalInstallments = expense.installmentDetails?.totalInstallments || 0;
  let paidCount = 0;

  if (groupId) {
    // Look for all sister installments in allExpenses
    const groupExpenses = allExpenses.filter(
      (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
    );

    if (groupExpenses.length > 0) {
      totalInstallments = Math.max(totalInstallments, groupExpenses.length);
      paidCount = groupExpenses.filter((e) => e.status === 'paid').length;
    } else {
      // Look up group object
      const grp = groups.find((g) => g.id === groupId);
      if (grp) {
        totalInstallments = grp.totalInstallments;
        paidCount = grp.paidInstallments;
      }
    }
  } else if (matchPattern) {
    totalInstallments = parseInt(matchPattern[2], 10) || 1;
    // Look up sister expenses by matching cleanTitle
    const sisters = allExpenses.filter((e) => {
      const sClean = e.description
        .replace(/\s*\(\d+\/\d+\)\s*$/, '')
        .replace(/\s*\d+\/\d+\s*$/, '')
        .trim();
      return sClean.toLowerCase() === cleanTitle.toLowerCase();
    });

    if (sisters.length > 0) {
      totalInstallments = Math.max(totalInstallments, sisters.length);
      paidCount = sisters.filter((e) => e.status === 'paid').length;
    } else {
      paidCount = expense.status === 'paid' ? 1 : 0;
    }
  }

  if (totalInstallments === 0) totalInstallments = 1;
  const remainingCount = Math.max(0, totalInstallments - paidCount);
  const isFullyPaid = remainingCount === 0 || paidCount >= totalInstallments;

  return {
    isInstallment: true,
    cleanTitle: cleanTitle || expense.description,
    paidCount,
    remainingCount,
    totalInstallments,
    isFullyPaid,
    progressText: `${paidCount}/${remainingCount}`,
  };
}

/**
 * Formats group progress as [Pagas]/[Restantes]
 */
export function getGroupProgressInfo(
  group: InstallmentGroup,
  allExpenses: Expense[] = []
): {
  paidCount: number;
  remainingCount: number;
  totalInstallments: number;
  isFullyPaid: boolean;
  progressText: string;
} {
  const groupExpenses = allExpenses.filter(
    (e) => e.type === 'installment' && e.installmentDetails?.installmentId === group.id
  );

  const totalInstallments =
    groupExpenses.length > 0 ? groupExpenses.length : group.totalInstallments;

  const paidCount =
    groupExpenses.length > 0
      ? groupExpenses.filter((e) => e.status === 'paid').length
      : group.paidInstallments;

  const remainingCount = Math.max(0, totalInstallments - paidCount);
  const isFullyPaid = remainingCount === 0 || paidCount >= totalInstallments;

  return {
    paidCount,
    remainingCount,
    totalInstallments,
    isFullyPaid,
    progressText: `${paidCount}/${remainingCount}`,
  };
}
