import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  CheckCheck,
  Plus,
  Trash2,
  Edit2,
  Zap,
  Check,
  Calendar as CalendarIcon,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Expense, FilterStatus, InstallmentGroup } from '../types';
import {
  formatBRL,
  formatISODateToBR,
  isOverdue,
  isDueToday,
} from '../lib/constants';
import { getInstallmentProgressInfo } from '../lib/installmentProgress';

interface FintechExpenseListProps {
  expenses: Expense[];
  allExpenses?: Expense[];
  installmentGroups?: InstallmentGroup[];
  currentMonthKey: string;
  onToggleStatus: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onOpenNewModal: () => void;
  filterStatusOverride?: FilterStatus | null;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

const CATEGORY_EMOJIS: Record<string, { icon: string; bg: string }> = {
  Moradia: { icon: '🏠', bg: 'bg-blue-100' },
  Alimentação: { icon: '🛒', bg: 'bg-amber-100' },
  Transporte: { icon: '🚗', bg: 'bg-orange-100' },
  Lazer: { icon: '🍿', bg: 'bg-purple-100' },
  Saúde: { icon: '💊', bg: 'bg-rose-100' },
  Educação: { icon: '📚', bg: 'bg-cyan-100' },
  'Cartão de Crédito': { icon: '💳', bg: 'bg-violet-100' },
  Serviços: { icon: '⚡', bg: 'bg-emerald-100' },
  Investimentos: { icon: '📈', bg: 'bg-teal-100' },
  Outros: { icon: '📦', bg: 'bg-slate-100' },
};

export const FintechExpenseList: React.FC<FintechExpenseListProps> = ({
  expenses,
  allExpenses,
  installmentGroups,
  onToggleStatus,
  onEdit,
  onDelete,
  onOpenNewModal,
  filterStatusOverride,
  hideValues = false,
  onToggleHideValues,
}) => {
  const [filter, setFilter] = useState<FilterStatus>(filterStatusOverride || 'all');
  const [search, setSearch] = useState('');
  const [showPayAllConfirm, setShowPayAllConfirm] = useState(false);

  // Sync override if provided
  React.useEffect(() => {
    if (filterStatusOverride) {
      setFilter(filterStatusOverride);
    }
  }, [filterStatusOverride]);

  const masterExpensesList = allExpenses && allExpenses.length > 0 ? allExpenses : expenses;

  // Filter expenses
  const filtered = expenses.filter((exp) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchDesc = exp.description.toLowerCase().includes(q);
      const matchCat = exp.category.toLowerCase().includes(q);
      const matchMethod = exp.paymentMethod.toLowerCase().includes(q);
      if (!matchDesc && !matchCat && !matchMethod) return false;
    }

    if (filter === 'all') return true;
    if (filter === 'paid') return exp.status === 'paid';
    if (filter === 'pending') return exp.status === 'pending';
    if (filter === 'overdue') return isOverdue(exp.dueDate, exp.status);
    return true;
  });

  const pendingCount = expenses.filter((e) => e.status === 'pending').length;
  const paidCount = expenses.filter((e) => e.status === 'paid').length;
  const overdueCount = expenses.filter((e) => isOverdue(e.dueDate, e.status)).length;
  const pendingVisible = filtered.filter((e) => e.status === 'pending');

  const handlePayAllVisible = () => {
    pendingVisible.forEach((e) => onToggleStatus(e.id));
    setShowPayAllConfirm(false);
  };

  return (
    <div className="w-full bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-slate-100/90 space-y-4 transition-all">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-purple-100 text-[#6332ec] flex items-center justify-center font-bold">
            <Zap className="w-4 h-4 fill-[#6332ec]" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Minhas Dívidas & Contas do Mês
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {onToggleHideValues && (
            <button
              type="button"
              onClick={onToggleHideValues}
              className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                hideValues
                  ? 'bg-purple-100 border-purple-300 text-[#6332ec] shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#6332ec] hover:border-purple-300'
              }`}
              title={hideValues ? 'Mostrar valores das dívidas' : 'Ocultar valores das dívidas (olhinho)'}
            >
              {hideValues ? <EyeOff className="w-3.5 h-3.5 text-[#6332ec]" /> : <Eye className="w-3.5 h-3.5 text-slate-500" />}
              <span>{hideValues ? 'Mostrar dívidas' : 'Ocultar dívidas'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
            <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
            <span className="hidden sm:inline">Sincronizado</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filter === 'all'
                ? 'bg-[#6332ec] text-white shadow-md shadow-purple-500/25'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas ({expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filter === 'pending'
                ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Pendentes ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('paid')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filter === 'paid'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Pagas ({paidCount})
          </button>
          {overdueCount > 0 && (
            <button
              type="button"
              onClick={() => setFilter('overdue')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'overdue'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                  : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
              }`}
            >
              Vencidas ({overdueCount})
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-44 bg-slate-50 border border-slate-200 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Pay all visible button if there are pending items */}
      {pendingVisible.length > 1 && (
        <div className="flex items-center justify-between bg-purple-50/70 p-3 rounded-2xl border border-purple-100">
          <span className="text-xs font-bold text-purple-900">
            {pendingVisible.length} contas pendentes na lista
          </span>
          <button
            type="button"
            onClick={() => setShowPayAllConfirm(true)}
            className="px-3 py-1 rounded-xl bg-[#6332ec] hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Quitar Todas</span>
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      {showPayAllConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 border border-slate-100">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCheck className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">
                Quitar {pendingVisible.length} contas visíveis?
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Todas as despesas pendentes deste filtro serão marcadas como quitadas hoje.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPayAllConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handlePayAllVisible}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-md cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expenses List */}
      {filtered.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-2xl">
            ✨
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-black text-slate-900">
              Nenhuma conta para este filtro
            </h4>
            <p className="text-xs text-slate-400 max-w-xs mt-1">
              {search
                ? `Nenhum resultado encontrado para "${search}".`
                : 'Cadastre suas contas do mês tocando no botão roxo (+).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="px-4 py-2 rounded-2xl bg-[#6332ec] hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-600/30 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Conta</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((exp) => {
            const isPaid = exp.status === 'paid';
            const overdue = isOverdue(exp.dueDate, exp.status);
            const dueToday = isDueToday(exp.dueDate);
            const catInfo = CATEGORY_EMOJIS[exp.category] || CATEGORY_EMOJIS['Outros'];
            const itemIcon = exp.icon || catInfo.icon;
            const itemIconBg = exp.iconBg || catInfo.bg;

            // Compute exact installment progress [Pagas]/[Restantes]
            const progress = getInstallmentProgressInfo(
              exp,
              masterExpensesList,
              installmentGroups || []
            );

            return (
              <div
                key={exp.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group transition-colors"
              >
                {/* Left: Category/Custom Icon & Details (Clickable to Edit) */}
                <div
                  onClick={() => onEdit(exp)}
                  className="flex items-center gap-3 min-w-0 cursor-pointer flex-1 group/item"
                  title="Toque para editar o valor, nome ou data desta conta"
                >
                  {/* Category Squircle Icon */}
                  <div
                    className={`w-11 h-11 rounded-2xl ${itemIconBg} flex items-center justify-center text-xl shrink-0 shadow-sm group-hover/item:scale-105 transition-transform`}
                  >
                    {itemIcon}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Clean Title without (X/Y) in front */}
                    <h4
                      className={`text-sm sm:text-base font-bold truncate leading-tight flex items-center gap-1.5 ${
                        isPaid ? 'text-slate-400 line-through' : 'text-slate-900 group-hover/item:text-[#6332ec]'
                      } transition-colors`}
                    >
                      <span className="truncate">{progress.cleanTitle}</span>
                      <Edit2 className="w-3 h-3 opacity-0 group-hover/item:opacity-70 text-[#6332ec] shrink-0 transition-opacity" />
                    </h4>

                    {/* Progress Indicator PARCELA ATUAL / TOTAL DE PARCELAS */}
                    {progress.isInstallment && (
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-50 text-[#6332ec] border border-purple-200/80 text-[11px] font-black tracking-wide font-mono"
                          title="Toque para editar o número ou total de parcelas"
                        >
                          <span>{progress.progressText}</span>
                          <span className="text-[9px] font-medium opacity-75">parcelas</span>
                        </span>
                        {progress.isFullyPaid && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Totalmente Paga</span>
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {exp.category} • {exp.paymentMethod}
                      <span className="text-slate-300"> • </span>
                      <span
                        className={
                          overdue
                            ? 'text-rose-600 font-bold'
                            : dueToday
                            ? 'text-amber-600 font-bold'
                            : 'text-slate-400'
                        }
                      >
                        {dueToday ? 'Vence hoje' : overdue ? 'Atrasada' : formatISODateToBR(exp.dueDate)}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Right: Value, Status Toggle & Quick Actions */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <div className="text-right cursor-pointer" onClick={() => onEdit(exp)} title="Toque para editar">
                    <span
                      className={`text-sm sm:text-base font-black tracking-tight block ${
                        isPaid ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {hideValues ? '••••••' : formatBRL(exp.amount)}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {isPaid ? '✓ Quitado' : overdue ? '⚠️ Atrasado' : 'A pagar'}
                    </span>
                  </div>

                  {/* Toggle Status Button (Circle checkbox) */}
                  <button
                    type="button"
                    onClick={() => onToggleStatus(exp.id)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                      isPaid
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                        : 'border-2 border-slate-300 hover:border-[#6332ec] text-transparent hover:text-purple-300'
                    }`}
                    title={isPaid ? 'Marcar como Pendente' : 'Marcar como Pago'}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>

                  {/* Edit / Delete quick buttons */}
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(exp)}
                      className="p-1.5 rounded-xl text-slate-500 hover:text-[#6332ec] hover:bg-purple-50 active:scale-90 transition-all cursor-pointer"
                      title="Editar nome, valor, data ou categoria"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Deseja realmente excluir a conta "${progress.cleanTitle}" de ${formatBRL(exp.amount)}?`)) {
                          onDelete(exp.id);
                        }
                      }}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition-all cursor-pointer"
                      title="Excluir esta dívida"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Subtext */}
      <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-400">
        <div className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </div>
        <span>Identificado e registrado permanentemente na nuvem Firebase</span>
      </div>
    </div>
  );
};
