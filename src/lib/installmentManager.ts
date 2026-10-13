import { Expense, InstallmentGroup, ExpenseUpdateOptions } from '../types';
import { addMonthsToDate, getMonthKeyFromDate } from './storage';

export interface InstallmentUpdateResult {
  updatedExpenses: Expense[];
  updatedGroups: InstallmentGroup[];
  deletedExpenseIds: string[];
  deletedGroupIds: string[];
  affectedExpense: Expense;
  message: string;
}

/**
 * Clean description by stripping any trailing (X/Y) or X/Y suffix
 */
export function getCleanDescription(desc: string): string {
  return desc
    .replace(/\s*\(\d+\/\d+\)\s*$/, '')
    .replace(/\s*\d+\/\d+\s*$/, '')
    .trim();
}

/**
 * Core engine to edit and synchronize installments across months.
 * Handles:
 * - Changing total installments (adding new future months or removing excess)
 * - Changing current installment index (e.g. fixing 1/5 to 2/5)
 * - Changing installment value or total value
 * - Converting single expense to installment purchase
 * - Converting installment purchase to single expense
 * - Synchronizing changes to all sister installments or just the current one
 */
export function updateExpenseWithInstallmentLogic(
  currentExpense: Expense,
  allExpenses: Expense[],
  allGroups: InstallmentGroup[],
  options: ExpenseUpdateOptions = {},
  userId: string = 'admin'
): InstallmentUpdateResult {
  const now = new Date().toISOString();
  const cleanTitle = getCleanDescription(currentExpense.description);

  // -------------------------------------------------------------
  // CASE 1: CONVERT INSTALLMENT TO SINGLE EXPENSE
  // -------------------------------------------------------------
  if (options.convertToSingle) {
    const groupId = currentExpense.installmentDetails?.installmentId;
    const deletedExpenseIds: string[] = [];
    const deletedGroupIds: string[] = [];

    const convertedExpense: Expense = {
      ...currentExpense,
      userId,
      description: cleanTitle,
      type: 'single',
      installmentDetails: undefined,
      updatedAt: now,
    };

    let updatedExpenses = allExpenses.map((e) =>
      e.id === convertedExpense.id ? convertedExpense : e
    );

    if (groupId && options.deleteRemainingInstallmentsOnSingle) {
      // Remove other sister installments
      const sistersToDelete = allExpenses.filter(
        (e) =>
          e.type === 'installment' &&
          e.installmentDetails?.installmentId === groupId &&
          e.id !== convertedExpense.id
      );
      sistersToDelete.forEach((s) => deletedExpenseIds.push(s.id));
      deletedGroupIds.push(groupId);

      updatedExpenses = updatedExpenses.filter(
        (e) => !deletedExpenseIds.includes(e.id)
      );
    }

    const updatedGroups = allGroups.filter((g) => !deletedGroupIds.includes(g.id));

    return {
      updatedExpenses,
      updatedGroups,
      deletedExpenseIds,
      deletedGroupIds,
      affectedExpense: convertedExpense,
      message: 'Dívida convertida para conta avulsa com sucesso!',
    };
  }

  // -------------------------------------------------------------
  // CASE 2: CONVERT SINGLE EXPENSE TO INSTALLMENT PURCHASE
  // -------------------------------------------------------------
  if (options.convertToInstallment || (currentExpense.type === 'single' && (options.newTotalInstallments || 0) > 1)) {
    const totalCount = Math.max(2, Math.min(60, options.newTotalInstallments || 3));
    const currentIdx = Math.max(1, Math.min(totalCount, options.newCurrentInstallment || 1));
    const instAmount = options.newInstallmentAmount && options.newInstallmentAmount > 0
      ? options.newInstallmentAmount
      : currentExpense.amount;
    const totalAmount = options.newTotalAmount && options.newTotalAmount > 0
      ? options.newTotalAmount
      : instAmount * totalCount;

    const groupId = `inst-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const baseDueDate = currentExpense.dueDate;

    // First due date is calculated by subtracting (currentIdx - 1) months from baseDueDate
    const firstDueDate = addMonthsToDate(baseDueDate, -(currentIdx - 1));
    const lastDueDate = addMonthsToDate(firstDueDate, totalCount - 1);

    const convertedCurrentExpense: Expense = {
      ...currentExpense,
      userId,
      description: cleanTitle,
      amount: instAmount,
      type: 'installment',
      installmentDetails: {
        installmentId: groupId,
        installmentNumber: currentIdx,
        totalInstallments: totalCount,
        totalPurchaseAmount: totalAmount,
      },
      updatedAt: now,
    };

    const newExpensesList: Expense[] = [convertedCurrentExpense];

    // Generate other installments (i !== currentIdx)
    for (let i = 1; i <= totalCount; i++) {
      if (i === currentIdx) continue;

      const dueDate = addMonthsToDate(firstDueDate, i - 1);
      const monthKey = getMonthKeyFromDate(dueDate);

      newExpensesList.push({
        id: `exp-${groupId}-${i}`,
        userId,
        description: cleanTitle,
        amount: instAmount,
        dueDate,
        monthKey,
        category: currentExpense.category,
        paymentMethod: currentExpense.paymentMethod,
        status: 'pending',
        type: 'installment',
        icon: currentExpense.icon,
        iconBg: currentExpense.iconBg,
        notes: currentExpense.notes,
        installmentDetails: {
          installmentId: groupId,
          installmentNumber: i,
          totalInstallments: totalCount,
          totalPurchaseAmount: totalAmount,
        },
        createdAt: now,
        updatedAt: now,
      });
    }

    const newGroup: InstallmentGroup = {
      id: groupId,
      userId,
      title: cleanTitle,
      category: currentExpense.category,
      paymentMethod: currentExpense.paymentMethod,
      totalAmount,
      installmentAmount: instAmount,
      totalInstallments: totalCount,
      paidInstallments: currentExpense.status === 'paid' ? 1 : 0,
      firstDueDate,
      lastDueDate,
      createdAt: now,
      notes: currentExpense.notes,
      icon: currentExpense.icon,
      iconBg: currentExpense.iconBg,
      status: 'active',
    };

    const otherExpenses = allExpenses.filter((e) => e.id !== currentExpense.id);
    const updatedExpenses = [...otherExpenses, ...newExpensesList];
    const updatedGroups = [newGroup, ...allGroups];

    return {
      updatedExpenses,
      updatedGroups,
      deletedExpenseIds: [],
      deletedGroupIds: [],
      affectedExpense: convertedCurrentExpense,
      message: `Dívida convertida em parcelamento de ${totalCount}x! As parcelas foram geradas com sucesso.`,
    };
  }

  // -------------------------------------------------------------
  // CASE 3: EDITING EXISTING INSTALLMENT EXPENSE
  // -------------------------------------------------------------
  const groupId = currentExpense.installmentDetails?.installmentId;
  const isInstallment = currentExpense.type === 'installment' || Boolean(groupId);

  if (isInstallment) {
    let existingSisters = groupId
      ? allExpenses.filter(
          (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
        )
      : allExpenses.filter(
          (e) =>
            e.type === 'installment' &&
            getCleanDescription(e.description).toLowerCase() === cleanTitle.toLowerCase()
        );

    const effectiveGroupId = groupId || `inst-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const oldTotal = currentExpense.installmentDetails?.totalInstallments || existingSisters.length || 3;
    const newTotal = options.newTotalInstallments && options.newTotalInstallments > 0
      ? options.newTotalInstallments
      : oldTotal;

    const currentSisterIdx = existingSisters.findIndex((s) => s.id === currentExpense.id);
    const currentNum = currentExpense.installmentDetails?.installmentNumber ||
      (currentSisterIdx >= 0 ? currentSisterIdx + 1 : 1);

    const instAmount = options.newInstallmentAmount && options.newInstallmentAmount > 0
      ? options.newInstallmentAmount
      : currentExpense.amount;

    const totalPurchaseAmount = options.newTotalAmount && options.newTotalAmount > 0
      ? options.newTotalAmount
      : instAmount * newTotal;

    // -------------------------------------------------------------
    // SUBCASE 3B: EDITAR SOMENTE ESTE MÊS
    // Altera apenas a parcela do mês selecionado, mantendo todas as
    // demais parcelas dos outros meses como estão.
    // -------------------------------------------------------------
    if (!options.updateAllInstallments) {
      const origDetails = currentExpense.installmentDetails;
      const updatedSingleExpense: Expense = {
        ...currentExpense,
        userId,
        description: currentExpense.description.trim(),
        amount: currentExpense.amount,
        dueDate: currentExpense.dueDate,
        monthKey: currentExpense.dueDate.substring(0, 7),
        category: currentExpense.category,
        paymentMethod: currentExpense.paymentMethod,
        status: currentExpense.status,
        paidAt: currentExpense.status === 'paid' ? (currentExpense.paidAt || new Date().toISOString().split('T')[0]) : null,
        notes: currentExpense.notes,
        icon: currentExpense.icon,
        iconBg: currentExpense.iconBg,
        type: 'installment',
        installmentDetails: origDetails ? {
          ...origDetails,
          installmentId: effectiveGroupId,
        } : {
          installmentId: effectiveGroupId,
          installmentNumber: currentNum,
          totalInstallments: oldTotal,
          totalPurchaseAmount: currentExpense.amount * oldTotal,
        },
        updatedAt: now,
      };

      // Only this specific expense is modified; all other expenses remain exactly as they were
      const updatedExpenses = allExpenses.map((e) =>
        e.id === updatedSingleExpense.id ? updatedSingleExpense : e
      );

      // Recalculate group paid count based on current state of all expenses
      const groupExpenses = updatedExpenses.filter(
        (e) => e.type === 'installment' && e.installmentDetails?.installmentId === effectiveGroupId
      );
      const paidCount = groupExpenses.filter((e) => e.status === 'paid').length;

      const updatedGroups = allGroups.map((g) => {
        if (g.id === effectiveGroupId) {
          return {
            ...g,
            userId,
            paidInstallments: paidCount,
            status: (paidCount >= g.totalInstallments ? 'completed' : 'active') as 'completed' | 'active',
          };
        }
        return g;
      });

      return {
        updatedExpenses,
        updatedGroups,
        deletedExpenseIds: [],
        deletedGroupIds: [],
        affectedExpense: updatedSingleExpense,
        message: 'Parcela deste mês alterada com sucesso! (Demais meses mantidos inalterados)',
      };
    }

    // -------------------------------------------------------------
    // SUBCASE 3A: EDITAR TODOS OS MESES
    // Altera todas as parcelas pertencentes ao mesmo grupo de parcelamento,
    // incluindo os meses futuros e demais parcelas relacionadas.
    // -------------------------------------------------------------
    // Sort sisters by installmentNumber or dueDate
    existingSisters.sort((a, b) => {
      const numA = a.installmentDetails?.installmentNumber || 0;
      const numB = b.installmentDetails?.installmentNumber || 0;
      if (numA !== numB) return numA - numB;
      return (a.dueDate || '').localeCompare(b.dueDate || '');
    });

    // Calculate base first due date relative to the edited current expense
    const firstDueDate = addMonthsToDate(currentExpense.dueDate, -(currentNum - 1));
    const deletedExpenseIds: string[] = [];
    const updatedSisters: Expense[] = [];

    // Process each existing sister
    for (let idx = 0; idx < existingSisters.length; idx++) {
      const sister = existingSisters[idx];
      const sisterNum = sister.installmentDetails?.installmentNumber || (idx + 1);

      if (sisterNum > newTotal) {
        // Excess installment beyond the new total count to be permanently removed
        deletedExpenseIds.push(sister.id);
        continue;
      }

      const sisterDueDate = addMonthsToDate(firstDueDate, sisterNum - 1);
      const sisterMonthKey = getMonthKeyFromDate(sisterDueDate);

      if (sister.id === currentExpense.id) {
        // This is the currently edited expense
        updatedSisters.push({
          ...currentExpense,
          userId,
          description: cleanTitle,
          amount: instAmount,
          dueDate: currentExpense.dueDate,
          monthKey: currentExpense.dueDate.substring(0, 7),
          category: currentExpense.category,
          paymentMethod: currentExpense.paymentMethod,
          notes: currentExpense.notes,
          icon: currentExpense.icon,
          iconBg: currentExpense.iconBg,
          type: 'installment',
          installmentDetails: {
            installmentId: effectiveGroupId,
            installmentNumber: currentNum,
            totalInstallments: newTotal,
            totalPurchaseAmount,
          },
          updatedAt: now,
        });
      } else {
        // Sister installment from another month:
        // Update synchronized fields (title, amount, category, payment method, notes, icon, dueDate day)
        // while strictly PRESERVING payment status (paid/pending) and paidAt
        updatedSisters.push({
          ...sister,
          userId,
          description: cleanTitle,
          amount: instAmount,
          dueDate: sisterDueDate,
          monthKey: sisterMonthKey,
          category: currentExpense.category,
          paymentMethod: currentExpense.paymentMethod,
          notes: currentExpense.notes,
          icon: currentExpense.icon,
          iconBg: currentExpense.iconBg,
          type: 'installment',
          status: sister.status,
          paidAt: sister.paidAt,
          installmentDetails: {
            installmentId: effectiveGroupId,
            installmentNumber: sisterNum,
            totalInstallments: newTotal,
            totalPurchaseAmount,
          },
          updatedAt: now,
        });
      }
    }

    // Ensure the current expense is included if it was newly mapped
    if (!updatedSisters.some((e) => e.id === currentExpense.id)) {
      updatedSisters.push({
        ...currentExpense,
        userId,
        description: cleanTitle,
        amount: instAmount,
        dueDate: currentExpense.dueDate,
        monthKey: currentExpense.dueDate.substring(0, 7),
        category: currentExpense.category,
        paymentMethod: currentExpense.paymentMethod,
        notes: currentExpense.notes,
        icon: currentExpense.icon,
        iconBg: currentExpense.iconBg,
        type: 'installment',
        installmentDetails: {
          installmentId: effectiveGroupId,
          installmentNumber: currentNum,
          totalInstallments: newTotal,
          totalPurchaseAmount,
        },
        updatedAt: now,
      });
    }

    // Generate any missing future installments if total was increased
    const highestExistingNum = Math.min(newTotal, existingSisters.length);
    if (newTotal > highestExistingNum) {
      for (let num = highestExistingNum + 1; num <= newTotal; num++) {
        const dueDate = addMonthsToDate(firstDueDate, num - 1);
        const monthKey = getMonthKeyFromDate(dueDate);

        updatedSisters.push({
          id: `exp-${effectiveGroupId}-${num}`,
          userId,
          description: cleanTitle,
          amount: instAmount,
          dueDate,
          monthKey,
          category: currentExpense.category,
          paymentMethod: currentExpense.paymentMethod,
          status: 'pending',
          type: 'installment',
          icon: currentExpense.icon,
          iconBg: currentExpense.iconBg,
          notes: currentExpense.notes,
          installmentDetails: {
            installmentId: effectiveGroupId,
            installmentNumber: num,
            totalInstallments: newTotal,
            totalPurchaseAmount,
          },
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    // Sort updated sisters by dueDate
    updatedSisters.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

    // Recalculate group info
    const paidCount = updatedSisters.filter((e) => e.status === 'paid').length;
    const lastDueDate = addMonthsToDate(firstDueDate, newTotal - 1);

    let groupFound = false;
    const updatedGroups = allGroups.map((g) => {
      if (g.id === effectiveGroupId) {
        groupFound = true;
        return {
          ...g,
          userId,
          title: cleanTitle,
          category: currentExpense.category,
          paymentMethod: currentExpense.paymentMethod,
          totalAmount: totalPurchaseAmount,
          installmentAmount: instAmount,
          totalInstallments: newTotal,
          paidInstallments: paidCount,
          lastDueDate,
          icon: currentExpense.icon,
          iconBg: currentExpense.iconBg,
          status: (paidCount >= newTotal ? 'completed' : 'active') as 'completed' | 'active',
        };
      }
      return g;
    });

    if (!groupFound) {
      updatedGroups.unshift({
        id: effectiveGroupId,
        userId,
        title: cleanTitle,
        category: currentExpense.category,
        paymentMethod: currentExpense.paymentMethod,
        totalAmount: totalPurchaseAmount,
        installmentAmount: instAmount,
        totalInstallments: newTotal,
        paidInstallments: paidCount,
        firstDueDate,
        lastDueDate,
        createdAt: now,
        icon: currentExpense.icon,
        iconBg: currentExpense.iconBg,
        status: (paidCount >= newTotal ? 'completed' : 'active') as 'completed' | 'active',
      });
    }

    // Merge back with unaffected expenses (ensure no other expense or group is touched)
    const affectedIds = new Set([
      ...updatedSisters.map((e) => e.id),
      ...deletedExpenseIds,
    ]);
    const otherExpenses = allExpenses.filter((e) => !affectedIds.has(e.id));
    const finalExpenses = [...otherExpenses, ...updatedSisters];

    const affectedItem = updatedSisters.find((e) => e.id === currentExpense.id) || updatedSisters[0];

    return {
      updatedExpenses: finalExpenses,
      updatedGroups,
      deletedExpenseIds,
      deletedGroupIds: [],
      affectedExpense: affectedItem,
      message: `Todas as parcelas (${newTotal} parcelas) foram atualizadas com sucesso!`,
    };
  }

  // -------------------------------------------------------------
  // DEFAULT CASE: REGULAR EXPENSE UPDATE (NOT INSTALLMENT)
  // -------------------------------------------------------------
  const updatedExp: Expense = {
    ...currentExpense,
    userId,
    updatedAt: now,
  };

  const updatedExpenses = allExpenses.map((e) => (e.id === updatedExp.id ? updatedExp : e));

  return {
    updatedExpenses,
    updatedGroups: allGroups,
    deletedExpenseIds: [],
    deletedGroupIds: [],
    affectedExpense: updatedExp,
    message: 'Dívida atualizada com sucesso!',
  };
}
