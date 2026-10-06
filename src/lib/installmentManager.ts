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

    // If sisters is empty or just current expense, handle group creation if needed
    const effectiveGroupId = groupId || `inst-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const oldTotal = currentExpense.installmentDetails?.totalInstallments || existingSisters.length || 3;
    const newTotal = options.newTotalInstallments && options.newTotalInstallments > 0
      ? options.newTotalInstallments
      : oldTotal;

    const newCurrentIdx = options.newCurrentInstallment && options.newCurrentInstallment > 0
      ? Math.min(newTotal, options.newCurrentInstallment)
      : currentExpense.installmentDetails?.installmentNumber || 1;

    const instAmount = options.newInstallmentAmount && options.newInstallmentAmount > 0
      ? options.newInstallmentAmount
      : currentExpense.amount;

    const totalPurchaseAmount = options.newTotalAmount && options.newTotalAmount > 0
      ? options.newTotalAmount
      : instAmount * newTotal;

    const deletedExpenseIds: string[] = [];

    // --- SUBCASE 3A: UPDATE ALL SISTER INSTALLMENTS IN THE GROUP ---
    if (options.updateAllInstallments) {
      // Sort sisters by installment number or dueDate
      existingSisters.sort((a, b) => {
        const numA = a.installmentDetails?.installmentNumber || 0;
        const numB = b.installmentDetails?.installmentNumber || 0;
        if (numA !== numB) return numA - numB;
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      });

      // Find the first due date to reliably project future months
      const firstSister = existingSisters.find(
        (s) => s.installmentDetails?.installmentNumber === 1
      ) || existingSisters[0];
      const firstDueDate = firstSister
        ? firstSister.dueDate
        : addMonthsToDate(currentExpense.dueDate, -(newCurrentIdx - 1));

      const updatedSisters: Expense[] = [];

      // 1. Process existing sisters up to newTotal
      for (let idx = 0; idx < existingSisters.length; idx++) {
        const sister = existingSisters[idx];
        const assignedNumber = idx + 1;

        if (assignedNumber > newTotal) {
          // Excess installment to be removed!
          deletedExpenseIds.push(sister.id);
          continue;
        }

        if (sister.id === currentExpense.id) {
          // This is the current expense being edited
          updatedSisters.push({
            ...currentExpense,
            userId,
            description: cleanTitle,
            amount: instAmount,
            type: 'installment',
            installmentDetails: {
              installmentId: effectiveGroupId,
              installmentNumber: newCurrentIdx,
              totalInstallments: newTotal,
              totalPurchaseAmount,
            },
            updatedAt: now,
          });
        } else {
          // Sister installment
          updatedSisters.push({
            ...sister,
            userId,
            description: cleanTitle,
            amount: instAmount,
            category: currentExpense.category,
            paymentMethod: currentExpense.paymentMethod,
            icon: currentExpense.icon,
            iconBg: currentExpense.iconBg,
            type: 'installment',
            installmentDetails: {
              installmentId: effectiveGroupId,
              installmentNumber: assignedNumber === newCurrentIdx ? (newCurrentIdx === 1 ? 2 : 1) : assignedNumber,
              totalInstallments: newTotal,
              totalPurchaseAmount,
            },
            updatedAt: now,
          });
        }
      }

      // If currentExpense was not among existingSisters, ensure it is added
      if (!updatedSisters.some((e) => e.id === currentExpense.id)) {
        updatedSisters.push({
          ...currentExpense,
          userId,
          description: cleanTitle,
          amount: instAmount,
          type: 'installment',
          installmentDetails: {
            installmentId: effectiveGroupId,
            installmentNumber: newCurrentIdx,
            totalInstallments: newTotal,
            totalPurchaseAmount,
          },
          updatedAt: now,
        });
      }

      // 2. If newTotal > existingSisters.length, generate missing future installments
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

      // Ensure unique installment numbers 1..newTotal
      updatedSisters.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
      const normalizedSisters = updatedSisters.map((e, index) => {
        const itemNumber = e.id === currentExpense.id ? newCurrentIdx : (index + 1);
        return {
          ...e,
          installmentDetails: {
            installmentId: effectiveGroupId,
            installmentNumber: itemNumber,
            totalInstallments: newTotal,
            totalPurchaseAmount,
          },
        };
      });

      // Recalculate group info
      const paidCount = normalizedSisters.filter((e) => e.status === 'paid').length;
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

      // Merge back with unaffected expenses
      const affectedIds = new Set([
        ...normalizedSisters.map((e) => e.id),
        ...deletedExpenseIds,
      ]);
      const otherExpenses = allExpenses.filter((e) => !affectedIds.has(e.id));
      const updatedExpenses = [...otherExpenses, ...normalizedSisters];

      const affectedItem = normalizedSisters.find((e) => e.id === currentExpense.id) || normalizedSisters[0];

      return {
        updatedExpenses,
        updatedGroups,
        deletedExpenseIds,
        deletedGroupIds: [],
        affectedExpense: affectedItem,
        message: `Parcelamento atualizado com sucesso! (${newTotal} parcelas sincronizadas)`,
      };
    }

    // --- SUBCASE 3B: UPDATE ONLY THIS SPECIFIC INSTALLMENT ---
    const updatedSingleExpense: Expense = {
      ...currentExpense,
      userId,
      amount: instAmount,
      type: 'installment',
      installmentDetails: {
        installmentId: effectiveGroupId,
        installmentNumber: newCurrentIdx,
        totalInstallments: newTotal,
        totalPurchaseAmount,
      },
      updatedAt: now,
    };

    const updatedExpenses = allExpenses.map((e) =>
      e.id === updatedSingleExpense.id ? updatedSingleExpense : e
    );

    // Update group paid count if status changed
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
      message: `Parcela ${newCurrentIdx}/${newTotal} atualizada com sucesso!`,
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
