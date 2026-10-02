import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  CheckCheck,
  Plus,
  Download,
  Trash2,
  Edit2,
  CreditCard,
  Calendar,
  Layers,
  Repeat,
  AlertCircle,
} from 'lucide-react';
import { Expense, FilterStatus } from '../types';
import {
  formatBRL,
  formatISODateToBR,
  isOverdue,
  isDueToday,
  CATEGORY_COLORS,
} from '../lib/constants';
import { getInstallmentProgressInfo } from '../lib/installmentProgress';

interface ExpenseListProps {
  expenses: Expense[];
  allExpenses?: Expense[];
  currentMonthKey?: string;
  onToggleStatus: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onPayAllVisible: (visibleIds: string[]) => void;
  onOpenNewModal: () => void;
  onExportCSV: () => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  allExpenses,
  currentMonthKey,
  onToggleStatus,
  onEdit,
  onDelete,
  onPayAllVisible,
  onOpenNewModal,
  onExportCSV,
}) => {
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');
  const [showPayAllConfirm, setShowPayAllConfirm] = useState(false);

  // Filter logic for current month
  const filtered = expenses.filter((exp) => {
    // Search match
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchDesc = exp.description.toLowerCase().includes(q);
      const matchCat = exp.category.toLowerCase().includes(q);
      const matchMethod = exp.paymentMethod.toLowerCase().includes(q);
      const matchNotes = (exp.notes || '').toLowerCase().includes(q);
      if (!matchDesc && !matchCat && !matchMethod && !matchNotes) return false;
    }

    // Status filter
    if (filter === 'all') return true;
    if (filter === 'paid') return exp.status === 'paid';
    if (filter === 'pending') return exp.status === 'pending';
    if (filter === 'overdue') return isOverdue(exp.dueDate, exp.status);
    return true;
  });

  const pendingVisible = filtered.filter((e) => e.status === 'pending');

  const handleConfirmPayAll = () => {
    const ids = pendingVisible.map((e) => e.id);
    if (ids.length > 0) {
      onPayAllVisible(ids);
    }
    setShowPayAllConfirm(false);
  };

  // Counts for tabs
  const allCount = expenses.length;
  const paidCount = expenses.filter((e) => e.status === 'paid').length;
  const pendingCount = expenses.filter((e) => e.status === 'pending').length;
  const overdueCount = expenses.filter((e) => isOverdue(e.dueDate, e.status)).length;

  return (
    <div className="space-y-2.5">
      {/* Action Bar & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/95 border border-slate-800 p-3 sm:p-4 rounded-2xl shadow-md">
        {/* Left: Filter Buttons (Larger & More Robust) */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              filter === 'all'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Todas ({allCount})
          </button>

          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              filter === 'pending'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                : 'bg-slate-800 text-amber-300 hover:bg-slate-700'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Pendentes ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('paid')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              filter === 'paid'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'bg-slate-800 text-emerald-300 hover:bg-slate-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Pagas ({paidCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('overdue')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              filter === 'overdue'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : overdueCount > 0
                ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Vencidas ({overdueCount})</span>
          </button>
        </div>

        {/* Right: Search & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search box */}
          <div className="relative flex-1 sm:w-52 md:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Buscar conta / dívida..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/95 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors shadow-inner"
            />
          </div>

          {/* Pay all visible button */}
          {pendingVisible.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPayAllConfirm(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/35 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
              title="Quitar todas as contas pendentes da lista visível"
            >
              <CheckCheck className="w-4 h-4 text-emerald-400" />
              <span>Quitar Todas ({pendingVisible.length})</span>
            </button>
          )}

          {/* Export CSV */}
          <button
            type="button"
            onClick={onExportCSV}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-sm transition-colors"
            title="Baixar lista em planilha CSV"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Add New Expense Button */}
          <button
            type="button"
            onClick={onOpenNewModal}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-indigo-600/30 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Conta</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal for Pay All */}
      {showPayAllConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCheck className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base sm:text-lg font-black text-white">
                Pagar todas as {pendingVisible.length} contas visíveis?
              </h4>
              <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
                Todas as despesas pendentes exibidas no filtro atual serão marcadas como quitadas com a data de hoje.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowPayAllConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs sm:text-sm font-semibold hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmPayAll}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
              >
                Confirmar Quitação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Table or Cards */}
      {filtered.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-8 sm:p-14 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-white">
              Nenhuma conta para este mês
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mt-1">
              {search
                ? `Nenhum resultado para "${search}". Tente outro termo.`
                : filter !== 'all'
                ? `Não há contas com o filtro selecionado (${filter}).`
                : 'Você ainda não cadastrou despesas para este mês.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Nova Conta</span>
          </button>
        </div>
      ) : (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
          {/* List header (desktop) */}
          <div className="hidden md:grid md:grid-cols-12 gap-3 px-5 py-3 bg-slate-950/70 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <div className="col-span-1 text-center">Status</div>
            <div className="col-span-4">Descrição da Dívida</div>
            <div className="col-span-2">Categoria</div>
            <div className="col-span-2">Vencimento</div>
            <div className="col-span-2 text-right">Valor</div>
            <div className="col-span-1 text-right">Ações</div>
          </div>

          {/* List items (Bigger, cleaner, robust, NO installment bars/badges) */}
          <div className="divide-y divide-slate-800/80">
            {filtered.map((exp) => {
              const isPaid = exp.status === 'paid';
              const overdue = isOverdue(exp.dueDate, exp.status);
              const dueToday = isDueToday(exp.dueDate);
              const catColor = CATEGORY_COLORS[exp.category] || CATEGORY_COLORS['Outros'];
              const progress = getInstallmentProgressInfo(exp, allExpenses || expenses);

              return (
                <div
                  key={exp.id}
                  className={`p-3.5 sm:px-5 sm:py-4 flex flex-col md:grid md:grid-cols-12 gap-3 md:items-center transition-all ${
                    isPaid
                      ? 'bg-slate-900/30 hover:bg-slate-900/60'
                      : overdue
                      ? 'bg-rose-950/15 hover:bg-rose-950/25 border-l-4 border-l-rose-500'
                      : 'hover:bg-slate-800/50'
                  }`}
                >
                  {/* Status Toggle & Checkbox (Bigger button) */}
                  <div className="flex items-center justify-between md:justify-center md:col-span-1">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(exp.id)}
                      className={`p-1 rounded-xl transition-transform active:scale-90 flex items-center gap-2 text-xs sm:text-sm font-bold ${
                        isPaid
                          ? 'text-emerald-400 hover:text-emerald-300'
                          : overdue
                          ? 'text-rose-400 hover:text-rose-300'
                          : 'text-amber-400 hover:text-amber-300'
                      }`}
                      title={isPaid ? 'Marcar como Pendente' : 'Marcar como Pago'}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 fill-emerald-500/20 text-emerald-400" />
                      ) : (
                        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl border-2 border-slate-600 hover:border-amber-400 flex items-center justify-center transition-colors" />
                      )}
                      <span className="md:hidden">
                        {isPaid ? 'Pago' : overdue ? 'Atrasado' : 'Pendente'}
                      </span>
                    </button>

                    {/* Mobile Amount (Bigger) */}
                    <div className="md:hidden text-right">
                      <span
                        className={`text-base sm:text-lg font-black ${
                          isPaid ? 'text-emerald-400 line-through opacity-80' : 'text-white'
                        }`}
                      >
                        {formatBRL(exp.amount)}
                      </span>
                    </div>
                  </div>

                  {/* Description & Progress below name */}
                  <div className="md:col-span-4 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-bold text-sm sm:text-base truncate ${
                          isPaid ? 'text-slate-400 line-through' : 'text-white'
                        }`}
                      >
                        {progress.cleanTitle}
                      </span>
                    </div>

                    {/* Progress Indicator [Pagas]/[Restantes] placed right BELOW the name */}
                    {progress.isInstallment && (
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-purple-950/60 text-purple-300 border border-purple-800 text-[11px] font-black font-mono tracking-wide">
                          {progress.progressText}
                        </span>
                        {progress.isFullyPaid ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded-md border border-emerald-800">
                            ✓ Totalmente Paga
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400">
                            ({progress.paidCount} paga{progress.paidCount === 1 ? '' : 's'}, {progress.remainingCount} restante{progress.remainingCount === 1 ? '' : 's'})
                          </span>
                        )}
                      </div>
                    )}

                    {/* Payment Method / Notes / Paid At stamp */}
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1 text-slate-400">
                        <CreditCard className="w-3.5 h-3.5" />
                        {exp.paymentMethod}
                      </span>
                      {isPaid && exp.paidAt && (
                        <span className="text-emerald-400 font-semibold">
                          • Pago em {formatISODateToBR(exp.paidAt)}
                        </span>
                      )}
                      {exp.notes && (
                        <span className="text-slate-400 truncate max-w-[180px] hidden sm:inline">
                          • {exp.notes}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Category (Larger pill) */}
                  <div className="md:col-span-2 flex items-center">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold ${catColor.badge} border ${catColor.border}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: catColor.hex }}
                      />
                      <span>{exp.category}</span>
                    </span>
                  </div>

                  {/* Due Date (Larger & clearer) */}
                  <div className="md:col-span-2 text-xs sm:text-sm">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span
                        className={
                          overdue
                            ? 'text-rose-400 font-extrabold'
                            : dueToday
                            ? 'text-amber-400 font-extrabold'
                            : 'text-slate-200 font-semibold'
                        }
                      >
                        {formatISODateToBR(exp.dueDate)}
                      </span>
                    </div>
                    {overdue && (
                      <span className="text-xs text-rose-400 font-bold block mt-0.5">
                        ⚠️ Atrasada
                      </span>
                    )}
                    {dueToday && !isPaid && (
                      <span className="text-xs text-amber-400 font-bold block mt-0.5">
                        ⚡ Vence Hoje
                      </span>
                    )}
                  </div>

                  {/* Desktop Amount (Bigger, bolder) */}
                  <div className="hidden md:block md:col-span-2 text-right">
                    <span
                      className={`text-base sm:text-lg font-black tracking-tight ${
                        isPaid ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {formatBRL(exp.amount)}
                    </span>
                  </div>

                  {/* Action buttons (Edit & Delete - Larger tap targets) */}
                  <div className="flex items-center justify-end gap-1.5 md:col-span-1">
                    <button
                      type="button"
                      onClick={() => onEdit(exp)}
                      className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      title="Editar conta"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(exp.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                      title="Excluir conta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
