import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  Filter,
  CheckCheck,
  Plus,
  Download,
  Trash2,
  Edit2,
  Tag,
  CreditCard,
  Calendar,
  Layers,
  Repeat,
  FileText,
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

interface ExpenseListProps {
  expenses: Expense[];
  onToggleStatus: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  onPayAllVisible: (visibleIds: string[]) => void;
  onOpenNewModal: () => void;
  onExportCSV: () => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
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

  // Filter logic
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
    <div className="space-y-3">
      {/* Action Bar & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-2xl shadow-sm">
        {/* Left: Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1.5 rounded-lg transition-all ${
              filter === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Todas ({allCount})
          </button>

          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              filter === 'pending'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-800 text-amber-300/80 hover:bg-slate-700'
            }`}
          >
            <Clock className="w-3 h-3 text-amber-400" />
            <span>Pendentes ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('paid')}
            className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              filter === 'paid'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-800 text-emerald-300/80 hover:bg-slate-700'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Pagas ({paidCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('overdue')}
            className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              filter === 'overdue'
                ? 'bg-rose-600 text-white shadow-sm'
                : overdueCount > 0
                ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            <span>Vencidas ({overdueCount})</span>
          </button>
        </div>

        {/* Right: Search & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search box */}
          <div className="relative flex-1 sm:w-48 md:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar conta..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700/80 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Pay all visible button */}
          {pendingVisible.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPayAllConfirm(true)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
              title="Quitar todas as contas pendentes da lista visível"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pagar Todas ({pendingVisible.length})</span>
            </button>
          )}

          {/* Export CSV */}
          <button
            type="button"
            onClick={onExportCSV}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 text-xs transition-colors"
            title="Baixar lista em planilha CSV"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Add New Expense Button */}
          <button
            type="button"
            onClick={onOpenNewModal}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Conta</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal for Pay All */}
      {showPayAllConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
              <CheckCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-white">
                Pagar todas as {pendingVisible.length} contas visíveis?
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Todas as despesas pendentes exibidas no filtro atual serão marcadas como quitadas com a data de hoje.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPayAllConfirm(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmPayAll}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md"
              >
                Sim, marcar como pagas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Table / Cards */}
      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-300">Nenhuma despesa encontrada</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {search ? 'Tente mudar o termo da busca' : 'Nenhuma conta cadastrada para este filtro ou mês.'}
            </p>
          </div>
          {!search && (
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadastrar primeira conta</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {/* Desktop Table Header */}
          <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <div className="col-span-1 text-center">Status</div>
            <div className="col-span-4">Descrição</div>
            <div className="col-span-2">Categoria</div>
            <div className="col-span-2">Vencimento</div>
            <div className="col-span-2 text-right">Valor</div>
            <div className="col-span-1 text-right">Ações</div>
          </div>

          {/* List items */}
          <div className="divide-y divide-slate-800/70">
            {filtered.map((exp) => {
              const overdue = isOverdue(exp.dueDate, exp.status);
              const dueToday = isDueToday(exp.dueDate);
              const catColor = CATEGORY_COLORS[exp.category] || CATEGORY_COLORS['Outros'];
              const isPaid = exp.status === 'paid';

              return (
                <div
                  key={exp.id}
                  className={`p-3 md:px-4 md:py-2.5 transition-colors flex flex-col md:grid md:grid-cols-12 md:items-center gap-2 md:gap-3 hover:bg-slate-800/40 ${
                    isPaid ? 'opacity-85' : overdue ? 'bg-rose-950/10' : ''
                  }`}
                >
                  {/* Status toggle check button */}
                  <div className="flex items-center justify-between md:col-span-1 md:justify-center">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(exp.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all active:scale-90 ${
                        isPaid
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                          : overdue
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 animate-pulse'
                          : 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                      }`}
                      title={isPaid ? 'Marcar como pendente' : 'Marcar como pago'}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="md:hidden">Pago</span>
                        </>
                      ) : overdue ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                          <span className="md:hidden">Vencido</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span className="md:hidden">Pagar</span>
                        </>
                      )}
                    </button>

                    {/* Mobile Value Display */}
                    <div className="text-right md:hidden">
                      <span className={`text-sm font-bold ${isPaid ? 'text-emerald-400' : 'text-white'}`}>
                        {formatBRL(exp.amount)}
                      </span>
                    </div>
                  </div>

                  {/* Description & Type Badge */}
                  <div className="md:col-span-4 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          isPaid ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {exp.description}
                      </span>

                      {/* Badges for installment or recurring */}
                      {exp.type === 'installment' && exp.installmentDetails && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          <Layers className="w-2.5 h-2.5" />
                          <span>
                            {exp.installmentDetails.installmentNumber}/
                            {exp.installmentDetails.totalInstallments}
                          </span>
                        </span>
                      )}

                      {exp.type === 'recurring' && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          <Repeat className="w-2.5 h-2.5" />
                          <span>Fixa</span>
                        </span>
                      )}
                    </div>

                    {/* Payment Method / Notes / Paid At stamp */}
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                      <span className="flex items-center gap-1 text-slate-400">
                        <CreditCard className="w-2.5 h-2.5" />
                        {exp.paymentMethod}
                      </span>
                      {isPaid && exp.paidAt && (
                        <span className="text-emerald-400 font-medium">
                          • Pago em {formatISODateToBR(exp.paidAt)}
                        </span>
                      )}
                      {exp.notes && (
                        <span className="text-slate-500 truncate max-w-[140px] hidden sm:inline">
                          • {exp.notes}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Category */}
                  <div className="md:col-span-2 flex items-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${catColor.badge} border ${catColor.border}`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: catColor.hex }}
                      />
                      <span>{exp.category}</span>
                    </span>
                  </div>

                  {/* Due Date */}
                  <div className="md:col-span-2 text-xs">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                      <span
                        className={
                          overdue
                            ? 'text-rose-400 font-bold'
                            : dueToday
                            ? 'text-amber-400 font-bold'
                            : 'text-slate-300'
                        }
                      >
                        {formatISODateToBR(exp.dueDate)}
                      </span>
                    </div>
                    {overdue && (
                      <span className="text-[10px] text-rose-400 font-semibold block">
                        Atrasada
                      </span>
                    )}
                    {dueToday && !isPaid && (
                      <span className="text-[10px] text-amber-400 font-semibold block">
                        Vence Hoje
                      </span>
                    )}
                  </div>

                  {/* Desktop Amount */}
                  <div className="hidden md:block md:col-span-2 text-right">
                    <span
                      className={`text-sm font-bold tracking-tight ${
                        isPaid ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {formatBRL(exp.amount)}
                    </span>
                  </div>

                  {/* Action buttons (Edit & Delete) */}
                  <div className="flex items-center justify-end gap-1 md:col-span-1">
                    <button
                      type="button"
                      onClick={() => onEdit(exp)}
                      className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
                      title="Editar conta"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(exp.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Excluir conta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
