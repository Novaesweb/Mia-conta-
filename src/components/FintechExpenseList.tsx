import React, { useState, useEffect } from 'react';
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
  Calculator,
  X,
  Layers,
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
  onBatchPay?: (ids: string[]) => void;
  onBatchDelete?: (ids: string[]) => void;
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
  onBatchPay,
  onBatchDelete,
  onOpenNewModal,
  filterStatusOverride,
  hideValues = false,
  onToggleHideValues,
}) => {
  const [filter, setFilter] = useState<FilterStatus>(filterStatusOverride || 'all');
  const [search, setSearch] = useState('');
  const [showPayAllConfirm, setShowPayAllConfirm] = useState(false);

  // Multi-selection & Calculator Mode State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isCalculatorMode, setIsCalculatorMode] = useState<boolean>(false);
  const [showBatchPayConfirm, setShowBatchPayConfirm] = useState<boolean>(false);
  const [showBatchDeleteConfirm, setShowBatchDeleteConfirm] = useState<boolean>(false);

  // Sync override if provided
  useEffect(() => {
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

  // Calculator Multi-selection Handlers
  const toggleSelectExpense = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllVisible = () => {
    const visibleIds = filtered.map((e) => e.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  // Selected items calculation
  const selectedExpenses = expenses.filter((e) => selectedIds.includes(e.id));
  const selectedTotal = selectedExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Build mathematical expression like: R$ 150 + R$ 300 + R$ 80 = R$ 530
  const buildCalculatorExpression = () => {
    if (selectedExpenses.length === 0) return 'Selecione as dívidas para somar';
    if (hideValues) return `${selectedExpenses.length} dívida(s) selecionada(s)`;

    if (selectedExpenses.length <= 3) {
      return selectedExpenses.map((e) => formatBRL(e.amount)).join(' + ');
    }
    const firstThree = selectedExpenses.slice(0, 3).map((e) => formatBRL(e.amount)).join(' + ');
    const remainingCount = selectedExpenses.length - 3;
    return `${firstThree} + (${remainingCount} mais)`;
  };

  const handleConfirmBatchPay = () => {
    if (onBatchPay && selectedIds.length > 0) {
      onBatchPay(selectedIds);
      clearSelection();
    } else {
      selectedIds.forEach((id) => onToggleStatus(id));
      clearSelection();
    }
    setShowBatchPayConfirm(false);
  };

  const handleConfirmBatchDelete = () => {
    if (onBatchDelete && selectedIds.length > 0) {
      onBatchDelete(selectedIds);
      clearSelection();
    } else {
      selectedIds.forEach((id) => onDelete(id));
      clearSelection();
    }
    setShowBatchDeleteConfirm(false);
  };

  return (
    <div className="w-full bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-slate-100/90 space-y-4 transition-all relative">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6332ec] flex items-center justify-center font-bold shrink-0">
            <Zap className="w-4 h-4 fill-[#6332ec]" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Minhas Dívidas & Contas do Mês
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Calculator Mode Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setIsCalculatorMode(!isCalculatorMode);
              if (isCalculatorMode && selectedIds.length > 0) {
                // keep selection or toggle
              }
            }}
            className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
              isCalculatorMode || selectedIds.length > 0
                ? 'bg-[#6332ec] text-white border-[#6332ec] shadow-md shadow-purple-600/20'
                : 'bg-purple-50 border-purple-200 text-[#6332ec] hover:bg-purple-100'
            }`}
            title="Calcular a soma de dívidas selecionadas como em uma calculadora"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{isCalculatorMode || selectedIds.length > 0 ? `Calculadora (${selectedIds.length})` : 'Calculadora'}</span>
          </button>

          {onToggleHideValues && (
            <button
              type="button"
              onClick={onToggleHideValues}
              className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                hideValues
                  ? 'bg-purple-100 border-purple-300 text-[#6332ec] shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#6332ec] hover:border-purple-300'
              }`}
              title={hideValues ? 'Mostrar valores das dívidas' : 'Ocultar valores das dívidas (olhinho)'}
            >
              {hideValues ? <EyeOff className="w-3.5 h-3.5 text-[#6332ec]" /> : <Eye className="w-3.5 h-3.5 text-slate-500" />}
              <span className="hidden sm:inline">{hideValues ? 'Mostrar' : 'Ocultar'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
            <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
            <span className="hidden sm:inline">Sincronizado</span>
          </div>
        </div>
      </div>

      {/* FILTER TABS & SEARCH */}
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

      {/* PAY ALL VISIBLE BANNER */}
      {pendingVisible.length > 1 && selectedIds.length === 0 && !isCalculatorMode && (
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

      {/* 🧮 DEBT CALCULATOR BAR / MULTI-SELECTION DOCK */}
      {(selectedIds.length > 0 || isCalculatorMode) && (
        <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white p-4 rounded-2xl shadow-xl border border-purple-500/30 space-y-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-purple-500/30 text-purple-300 flex items-center justify-center font-bold">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  Calculadora de Dívidas
                </h3>
                <p className="text-[11px] text-slate-300 font-mono truncate max-w-[220px] sm:max-w-xs">
                  {buildCalculatorExpression()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                {filtered.length > 0 && filtered.every((e) => selectedIds.includes(e.id))
                  ? 'Desmarcar'
                  : 'Marcar Todas'}
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-all cursor-pointer"
                  title="Limpar seleção"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Calculator Digital Display */}
          <div className="bg-black/40 border border-purple-500/20 rounded-xl p-3 flex items-center justify-between">
            <span className="text-xs text-purple-300 font-bold">
              {selectedIds.length} dívida(s) selecionada(s)
            </span>
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-bold">Soma Calculada:</span>
              <span className="text-lg sm:text-xl font-black text-emerald-400 font-mono tracking-tight">
                {hideValues ? '••••••' : formatBRL(selectedTotal)}
              </span>
            </div>
          </div>

          {/* Actions: Pagar / Quitar OR Apagar / Excluir */}
          <div className="flex items-center gap-2 pt-1 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setShowBatchPayConfirm(true)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Pagar Selecionadas ({selectedIds.length})</span>
            </button>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setShowBatchDeleteConfirm(true)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              title="Excluir permanentemente todas as dívidas selecionadas"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Apagar</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewModal}
              className="px-3 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
              title="Adicionar mais uma dívida ao aplicativo"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Dívida</span>
            </button>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: PAY ALL VISIBLE */}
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

      {/* CONFIRMATION MODAL: BATCH PAY SELECTED */}
      {showBatchPayConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 border border-slate-100">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCheck className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">
                Quitar {selectedIds.length} dívida(s) selecionada(s)?
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                Total acumulado na calculadora:{' '}
                <strong className="text-emerald-700">
                  {hideValues ? '••••••' : formatBRL(selectedTotal)}
                </strong>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Serão marcadas como pagas com a data de hoje.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBatchPayConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchPay}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-md cursor-pointer"
              >
                Sim, Quitar Dívidas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: BATCH DELETE SELECTED */}
      {showBatchDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4 border border-slate-100">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">
                Apagar {selectedIds.length} dívida(s) selecionada(s)?
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                Soma calculada:{' '}
                <strong className="text-slate-900">
                  {hideValues ? '••••••' : formatBRL(selectedTotal)}
                </strong>
              </p>
              <p className="text-[11px] text-rose-600 font-bold mt-1.5">
                Esta ação é permanente e removerá todas as dívidas selecionadas.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBatchDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-md cursor-pointer"
              >
                Sim, Apagar Dívidas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPENSES LIST */}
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
            const isSelected = selectedIds.includes(exp.id);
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
                className={`py-3.5 px-2.5 rounded-2xl transition-all my-1 flex items-center justify-between gap-2.5 sm:gap-3 group ${
                  isSelected
                    ? 'bg-purple-50/90 border-2 border-[#6332ec]/60 shadow-xs'
                    : 'hover:bg-slate-50/80 border border-transparent'
                }`}
              >
                {/* Selection Checkbox for Calculator Mode */}
                <button
                  type="button"
                  onClick={(e) => toggleSelectExpense(exp.id, e)}
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-lg flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#6332ec] text-white shadow-xs scale-105'
                      : 'border-2 border-slate-300 hover:border-purple-400 bg-white text-transparent'
                  }`}
                  title={isSelected ? 'Desmarcar da calculadora' : 'Adicionar à calculadora'}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </button>

                {/* Left: Category/Custom Icon & Details (Clickable to Edit or Select) */}
                <div
                  onClick={() => {
                    if (isCalculatorMode) {
                      toggleSelectExpense(exp.id);
                    } else {
                      onEdit(exp);
                    }
                  }}
                  className="flex items-center gap-2.5 sm:gap-3 min-w-0 cursor-pointer flex-1 group/item"
                  title="Toque para editar ou calcular esta conta"
                >
                  {/* Category Squircle Icon */}
                  <div
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl ${itemIconBg} flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm group-hover/item:scale-105 transition-transform`}
                  >
                    {itemIcon}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Clean Title */}
                    <h4
                      className={`text-sm sm:text-base font-bold break-words leading-snug flex items-center gap-1.5 flex-wrap ${
                        isPaid ? 'text-slate-400 line-through' : 'text-slate-900 group-hover/item:text-[#6332ec]'
                      } transition-colors`}
                    >
                      <span className="break-words">{progress.cleanTitle}</span>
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

                    <p className="text-xs text-slate-400 mt-0.5 break-words">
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
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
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
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                      isPaid
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                        : 'border-2 border-slate-300 hover:border-[#6332ec] text-transparent hover:text-purple-300'
                    }`}
                    title={isPaid ? 'Marcar como Pendente' : 'Marcar como Pago'}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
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
                      onClick={() => onDelete(exp.id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition-all cursor-pointer"
                      title={exp.type === 'installment' ? 'Excluir esta parcela' : 'Excluir esta dívida'}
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
