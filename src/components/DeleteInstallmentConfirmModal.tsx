import React, { useState } from 'react';
import {
  X,
  Trash2,
  Calendar,
  Layers,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { Expense, InstallmentGroup } from '../types';
import { formatBRL, formatISODateToBR } from '../lib/constants';
import { getInstallmentProgressInfo } from '../lib/installmentProgress';

interface DeleteInstallmentConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  expense: Expense | null;
  allExpenses: Expense[];
  installmentGroups: InstallmentGroup[];
  onDeleteOnlyThisMonth: (expenseId: string) => void;
  onDeleteAllInstallments: (groupId: string, associatedExpenseIds: string[]) => void;
  onDeleteSingleExpense?: (expenseId: string) => void;
}

export const DeleteInstallmentConfirmModal: React.FC<DeleteInstallmentConfirmModalProps> = ({
  isOpen,
  onClose,
  expense,
  allExpenses,
  installmentGroups,
  onDeleteOnlyThisMonth,
  onDeleteAllInstallments,
  onDeleteSingleExpense,
}) => {
  // Step 1: Choose between "this month" or "all installments"
  // Step 2: Critical confirmation required before permanently deleting all installments
  const [step, setStep] = useState<'choose' | 'confirm_all'>('choose');
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset step whenever modal opens with a new expense
  React.useEffect(() => {
    if (isOpen) {
      setStep('choose');
      setIsDeleting(false);
    }
  }, [isOpen, expense?.id]);

  if (!isOpen || !expense) return null;

  const progress = getInstallmentProgressInfo(expense, allExpenses, installmentGroups);
  const isInstallment = progress.isInstallment;

  // Find all sister expenses belonging to this installment group
  const groupId = expense.installmentDetails?.installmentId;
  const associatedExpenses = isInstallment
    ? allExpenses.filter((e) => {
        if (groupId && e.installmentDetails?.installmentId === groupId) return true;
        // Fallback for legacy items with matching clean title
        const cleanA = e.description.replace(/\s*\(\d+\/\d+\)\s*$/, '').trim().toLowerCase();
        const cleanB = progress.cleanTitle.toLowerCase();
        return e.type === 'installment' && cleanA === cleanB;
      })
    : [expense];

  const associatedExpenseIds = associatedExpenses.map((e) => e.id);
  const totalCount = Math.max(associatedExpenses.length, progress.totalInstallments || 1);
  const totalPurchaseAmount =
    expense.installmentDetails?.totalPurchaseAmount ||
    associatedExpenses.reduce((sum, e) => sum + e.amount, 0);

  // -------------------------------------------------------------
  // HANDLER: Single regular expense deletion (fallback)
  // -------------------------------------------------------------
  const handleConfirmSingleExpense = () => {
    setIsDeleting(true);
    if (onDeleteSingleExpense) {
      onDeleteSingleExpense(expense.id);
    } else {
      onDeleteOnlyThisMonth(expense.id);
    }
    onClose();
  };

  // -------------------------------------------------------------
  // HANDLER: Delete ONLY this month's installment
  // -------------------------------------------------------------
  const handleConfirmThisMonthOnly = () => {
    setIsDeleting(true);
    onDeleteOnlyThisMonth(expense.id);
    onClose();
  };

  // -------------------------------------------------------------
  // HANDLER: Delete ALL installments permanently
  // -------------------------------------------------------------
  const handleConfirmAllInstallments = () => {
    setIsDeleting(true);
    const targetGroupId = groupId || `group-${expense.id}`;
    onDeleteAllInstallments(targetGroupId, associatedExpenseIds);
    onClose();
  };

  // If this expense is NOT an installment, show simple single-expense confirmation
  if (!isInstallment) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 text-left">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Excluir Conta</h3>
                <p className="text-xs text-slate-400">Esta ação removerá a conta do sistema</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <h4 className="text-sm font-bold text-white truncate">{expense.description}</h4>
            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <span>Vencimento: {formatISODateToBR(expense.dueDate)}</span>
              <span className="font-bold text-white">{formatBRL(expense.amount)}</span>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Deseja realmente excluir esta conta definitivamente? A exclusão é permanente.
          </p>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmSingleExpense}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md shadow-rose-600/30 active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              <span>{isDeleting ? 'Excluindo...' : 'Excluir Definitivamente'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =============================================================
  // STEP 2: CLEAR CONFIRMATION BEFORE DELETING ALL INSTALLMENTS
  // =============================================================
  if (step === 'confirm_all') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150 text-left">
        <div className="bg-slate-900 border-2 border-rose-500/50 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4 animate-in zoom-in-95 duration-150">
          {/* Header Warning */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-rose-500/20">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border-2 border-rose-500 text-rose-400 flex items-center justify-center shrink-0 shadow-lg shadow-rose-950/40">
                <ShieldAlert className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] font-black tracking-wider text-rose-400 uppercase bg-rose-950/60 px-2 py-0.5 rounded-full border border-rose-500/40">
                  Ação Irreversível e Permanente
                </span>
                <h3 className="text-base sm:text-lg font-black text-white mt-1">
                  Excluir Todas as Parcelas?
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('choose')}
              disabled={isDeleting}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Explicit Warning Box */}
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-rose-200 space-y-2 text-xs">
            <p className="font-bold text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>ATENÇÃO: Todos os registros deste parcelamento serão removidos!</span>
            </p>
            <p className="leading-relaxed opacity-90">
              Esta ação excluirá <strong>permanentemente</strong> todas as parcelas pertencentes a este parcelamento:
              as parcelas dos <strong>meses anteriores</strong>, do <strong>mês atual</strong> e de todos os <strong>meses futuros</strong>.
            </p>
            <p className="leading-relaxed text-[11px] text-rose-300">
              Nenhuma parcela restante será mantida. Os dados serão removidos definitivamente do banco de dados na nuvem e do aplicativo.
            </p>
          </div>

          {/* Details Summary */}
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Compra / Dívida:</span>
              <span className="font-black text-white">{progress.cleanTitle}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Total de parcelas a remover:</span>
              <span className="font-black text-rose-400">{associatedExpenses.length} parcelas</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Valor de cada parcela:</span>
              <span className="font-bold text-white">{formatBRL(expense.amount)}</span>
            </div>
            {totalPurchaseAmount > 0 && (
              <div className="flex items-center justify-between pt-1 border-t border-slate-800 font-bold">
                <span className="text-slate-300">Valor total do parcelamento:</span>
                <span className="text-purple-300 font-black">{formatBRL(totalPurchaseAmount)}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setStep('choose')}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmAllInstallments}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-lg shadow-rose-600/40 active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4 stroke-[2.5]" />
              <span>{isDeleting ? 'Excluindo tudo...' : 'Sim, Excluir Todas Permanentemente'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =============================================================
  // STEP 1: CHOOSE BETWEEN "ESTE MÊS" OR "TODAS AS PARCELAS"
  // =============================================================
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 text-left">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">Exclusão de Parcela</h3>
              <p className="text-xs text-slate-400">
                Esta conta faz parte de uma compra parcelada
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Parcel Info Pill */}
        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-white truncate">{progress.cleanTitle}</h4>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-purple-950/80 text-purple-300 border border-purple-500/30 font-mono">
              Parcela {progress.progressText}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
            <span>Vencimento deste mês: {formatISODateToBR(expense.dueDate)}</span>
            <span className="font-bold text-white text-sm">{formatBRL(expense.amount)}</span>
          </div>
        </div>

        <p className="text-xs text-slate-300 font-semibold">
          Como deseja realizar a exclusão desta parcela?
        </p>

        {/* The Two Mandatory Options */}
        <div className="space-y-3">
          {/* OPTION 1: Excluir somente este mês */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition-all space-y-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h5 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                  <span>Excluir somente este mês</span>
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.2 rounded font-bold">
                    Apenas este mês
                  </span>
                </h5>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Exclui apenas a parcela do mês selecionado e mantém as demais parcelas do parcelamento nos outros meses normalmente.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleConfirmThisMonthOnly}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Excluir Somente Este Mês</span>
              </button>
            </div>
          </div>

          {/* OPTION 2: Excluir todas as parcelas */}
          <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/30 hover:border-rose-500/50 transition-all space-y-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h5 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                  <span>Excluir todas as parcelas</span>
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-bold">
                    Todas as parcelas
                  </span>
                </h5>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Exclui permanentemente todas as parcelas relacionadas ao mesmo grupo de parcelamento, incluindo as parcelas dos meses anteriores, do mês atual e dos meses futuros.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setStep('confirm_all')}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md shadow-rose-600/30 active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span>Avançar para Excluir Todas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer cancel */}
        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
