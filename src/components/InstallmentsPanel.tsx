import React, { useState } from 'react';
import {
  Layers,
  CheckCircle2,
  Calendar,
  FastForward,
  CheckCheck,
  TrendingDown,
  Trash2,
  Plus,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { InstallmentGroup, Expense } from '../types';
import { formatBRL, formatISODateToBR, CATEGORY_COLORS } from '../lib/constants';
import { getGroupProgressInfo } from '../lib/installmentProgress';

interface InstallmentsPanelProps {
  groups: InstallmentGroup[];
  expenses: Expense[];
  onAdvanceInstallment: (groupId: string) => void;
  onPayOffAllInstallments: (groupId: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onOpenNewModal: () => void;
}

export const InstallmentsPanel: React.FC<InstallmentsPanelProps> = ({
  groups,
  expenses,
  onAdvanceInstallment,
  onPayOffAllInstallments,
  onDeleteGroup,
  onOpenNewModal,
}) => {
  const [confirmPayOffId, setConfirmPayOffId] = useState<string | null>(null);

  // Calculate global summary for all installments
  const activeGroups = groups.filter((g) => g.status === 'active' || g.paidInstallments < g.totalInstallments);

  const totalContractedAmount = groups.reduce((acc, g) => acc + g.totalAmount, 0);

  // Real-time calculation of remaining debt from expenses belonging to these groups
  const calculateGroupDebt = (groupId: string) => {
    const groupExpenses = expenses.filter(
      (e) => e.type === 'installment' && e.installmentDetails?.installmentId === groupId
    );
    const pendingExpenses = groupExpenses.filter((e) => e.status === 'pending');
    const remainingAmount = pendingExpenses.reduce((sum, e) => sum + e.amount, 0);
    const paidExpensesCount = groupExpenses.filter((e) => e.status === 'paid').length;
    return {
      remainingAmount,
      paidCount: paidExpensesCount,
      totalCount: groupExpenses.length,
      pendingExpenses,
    };
  };

  const totalRemainingDebt = groups.reduce((acc, g) => {
    const { remainingAmount } = calculateGroupDebt(g.id);
    return acc + remainingAmount;
  }, 0);

  return (
    <div className="space-y-4">
      {/* Top Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 sm:p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">Financiamentos Ativos</span>
            <span className="text-lg sm:text-xl font-bold text-white">{activeGroups.length}</span>
            <span className="text-[11px] text-slate-500 block mt-0.5">compras parceladas</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl bg-slate-900/90 border border-amber-500/20 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-amber-400/90 block font-medium">Saldo Devedor Total</span>
            <span className="text-lg sm:text-xl font-bold text-amber-300">
              {formatBRL(totalRemainingDebt)}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">a pagar nos próximos meses</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">Valor Total Contratado</span>
            <span className="text-lg sm:text-xl font-bold text-slate-200">
              {formatBRL(totalContractedAmount)}
            </span>
            <span className="text-[11px] text-emerald-400 font-medium block mt-0.5">
              {formatBRL(totalContractedAmount - totalRemainingDebt)} já amortizado
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Header action */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <span>Acompanhamento de Compras Parceladas</span>
          </h3>
          <p className="text-xs text-slate-400">
            Monitore o avanço das parcelas, antecipe pagamentos ou quite o saldo devedor
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewModal}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo Parcelamento</span>
        </button>
      </div>

      {/* List of installment groups */}
      {groups.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-300">Nenhuma compra parcelada cadastrada</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Cadastre suas compras em 2x, 10x, 24x e o sistema distribui todas as contas automaticamente pelos meses.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar Compra Parcelada</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {groups.map((group) => {
            const { remainingAmount, paidCount, totalCount, pendingExpenses } = calculateGroupDebt(group.id);
            const total = totalCount || group.totalInstallments;
            const percentage = total > 0 ? Math.round((paidCount / total) * 100) : 0;
            const isCompleted = paidCount >= total;
            const catColor = CATEGORY_COLORS[group.category] || CATEGORY_COLORS['Outros'];
            const progress = getGroupProgressInfo(group, expenses);

            return (
              <div
                key={group.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCompleted
                    ? 'bg-slate-900/60 border-emerald-500/20'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-sm'
                }`}
              >
                {/* Title & Category & Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-sm font-bold text-white truncate">{group.title.replace(/\s*\(\d+\/\d+\)\s*$/, '').trim()}</h4>
                      {isCompleted && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          ✓ Totalmente Paga
                        </span>
                      )}
                    </div>

                    {/* Indicator PARCELA ATUAL / TOTAL DE PARCELAS */}
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-purple-950/60 text-purple-300 border border-purple-800 text-[11px] font-black font-mono tracking-wide">
                        {progress.progressText}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${catColor.badge} border ${catColor.border}`}
                      >
                        {group.category}
                      </span>
                      <span className="text-xs text-slate-400">
                        {group.paymentMethod}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteGroup(group.id)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Excluir este parcelamento e suas faturas"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Progress bar and counter */}
                <div className="mt-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">
                      Andamento: <span className="text-purple-300 font-bold font-mono">{progress.progressText}</span> (Parcela {progress.currentInstallment} de {progress.totalInstallments})
                    </span>
                    <span className="text-indigo-400 font-semibold">{percentage}%</span>
                  </div>

                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isCompleted
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-indigo-500 to-emerald-400'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                {/* Values and Dates Summary */}
                <div className="mt-3.5 grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Saldo Devedor Restante</span>
                    <span className={`font-bold ${isCompleted ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {formatBRL(remainingAmount)}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Valor Total da Compra</span>
                    <span className="font-semibold text-slate-300">
                      {formatBRL(group.totalAmount)}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Valor de Cada Parcela</span>
                    <span className="font-medium text-slate-300">
                      {formatBRL(group.installmentAmount)} / mês
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Previsão de Término</span>
                    <span className="font-medium text-indigo-300">
                      {formatISODateToBR(group.lastDueDate)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Antecipar / Quitar */}
                {!isCompleted && pendingExpenses.length > 0 && (
                  <div className="mt-3 flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onAdvanceInstallment(group.id)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                      title="Marca a próxima parcela pendente como paga hoje"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Antecipar Próxima ({formatBRL(group.installmentAmount)})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmPayOffId(group.id)}
                      className="py-1.5 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1 transition-colors active:scale-95"
                      title="Quitar todo o saldo restante de uma só vez"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Quitar Tudo</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal for Pay Off Group */}
      {confirmPayOffId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
              <CheckCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white">Quitar saldo restante?</h4>
              <p className="text-xs text-slate-400 mt-1">
                Todas as parcelas pendentes deste financiamento serão marcadas como pagas com a data de hoje.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmPayOffId(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onPayOffAllInstallments(confirmPayOffId);
                  setConfirmPayOffId(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md"
              >
                Sim, quitar todas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
