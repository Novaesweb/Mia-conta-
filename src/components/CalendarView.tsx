import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Expense } from '../types';
import {
  formatBRL,
  formatISODateToBR,
  isOverdue,
  isDueToday,
  MONTH_NAMES_PT,
} from '../lib/constants';
import { getInstallmentProgressInfo } from '../lib/installmentProgress';

interface CalendarViewProps {
  currentMonthKey: string; // YYYY-MM
  expenses: Expense[];
  onToggleStatus: (id: string) => void;
  onMonthChange?: (newMonthKey: string) => void;
  onEdit?: (expense: Expense) => void;
  onDelete?: (id: string) => void;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  currentMonthKey,
  expenses,
  onToggleStatus,
  onMonthChange,
  onEdit,
  onDelete,
  hideValues = false,
  onToggleHideValues,
}) => {
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);

  const [yearStr, monthStr] = currentMonthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-12

  const today = new Date();
  const todayMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const isCurrentMonth = currentMonthKey === todayMonthKey;

  // Month navigation handlers
  const handlePrevMonth = () => {
    let newM = month - 1;
    let newY = year;
    if (newM < 1) {
      newM = 12;
      newY -= 1;
    }
    const key = `${newY}-${String(newM).padStart(2, '0')}`;
    onMonthChange?.(key);
    setSelectedDayDate(null);
  };

  const handleNextMonth = () => {
    let newM = month + 1;
    let newY = year;
    if (newM > 12) {
      newM = 1;
      newY += 1;
    }
    const key = `${newY}-${String(newM).padStart(2, '0')}`;
    onMonthChange?.(key);
    setSelectedDayDate(null);
  };

  const handleGoToCurrentMonth = () => {
    onMonthChange?.(todayMonthKey);
    setSelectedDayDate(null);
  };

  // Days in month
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = new Date(year, month, 0).getDate();

  // Group month expenses by day
  const expensesByDate: Record<string, Expense[]> = {};
  for (const exp of expenses) {
    const isThisMonth = exp.monthKey === currentMonthKey || exp.dueDate?.startsWith(currentMonthKey);
    if (isThisMonth && exp.dueDate) {
      if (!expensesByDate[exp.dueDate]) {
        expensesByDate[exp.dueDate] = [];
      }
      expensesByDate[exp.dueDate].push(exp);
    }
  }

  const selectedDayExpenses = selectedDayDate ? expensesByDate[selectedDayDate] || [] : [];
  const weekDayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  return (
    <div className="space-y-4">
      {/* Calendar Grid Container */}
      <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-slate-100/90">
        {/* Calendar Header with prominent Month Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-100 text-[#6332ec] flex items-center justify-center font-bold shadow-xs">
              <CalendarIcon className="w-4 h-4 text-[#6332ec]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Calendário de Vencimentos
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Toque no dia para ver e quitar contas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleHideValues && (
              <button
                type="button"
                onClick={onToggleHideValues}
                className={`p-2 rounded-2xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs ${
                  hideValues
                    ? 'bg-purple-100 border-purple-300 text-[#6332ec]'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#6332ec] hover:border-purple-300'
                }`}
                title={hideValues ? 'Mostrar valores das contas' : 'Ocultar valores das contas (olhinho)'}
              >
                {hideValues ? <EyeOff className="w-4 h-4 text-[#6332ec]" /> : <Eye className="w-4 h-4 text-slate-500" />}
                <span className="hidden sm:inline">{hideValues ? 'Mostrar' : 'Ocultar'}</span>
              </button>
            )}

            {/* Month Navigator Controls */}
            {onMonthChange && (
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200/90 p-1 rounded-2xl shadow-xs">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-xl hover:bg-white hover:shadow-xs text-slate-700 active:scale-90 transition-all cursor-pointer"
                  title="Mês Anterior"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>

                <span className="text-xs sm:text-sm font-black text-slate-800 px-2 min-w-[110px] text-center tracking-tight">
                  {MONTH_NAMES_PT[month - 1]} {year}
                </span>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-xl hover:bg-white hover:shadow-xs text-slate-700 active:scale-90 transition-all cursor-pointer"
                  title="Próximo Mês"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>

                {!isCurrentMonth && (
                  <button
                    type="button"
                    onClick={handleGoToCurrentMonth}
                    className="px-2 py-1 ml-0.5 rounded-lg bg-[#6332ec] text-white text-[10px] font-bold hover:bg-purple-700 active:scale-95 transition-all shadow-xs"
                    title="Voltar para o mês atual"
                  >
                    Hoje
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 text-center text-xs font-bold text-slate-400">
          {weekDayLabels.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar days grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {/* Empty cells before month starts */}
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="min-h-[70px] sm:min-h-[90px] rounded-2xl bg-slate-50/60 border border-slate-100 opacity-40"
            />
          ))}

          {/* Month days */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dayStr = String(dayNum).padStart(2, '0');
            const dateStr = `${currentMonthKey}-${dayStr}`;
            const dayExpenses = expensesByDate[dateStr] || [];

            const totalAmount = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
            const hasOverdue = dayExpenses.some((e) => isOverdue(e.dueDate, e.status));
            const allPaid = dayExpenses.length > 0 && dayExpenses.every((e) => e.status === 'paid');
            const isToday = isDueToday(dateStr);
            const isSelected = selectedDayDate === dateStr;

            return (
              <div
                key={dateStr}
                onClick={() => dayExpenses.length > 0 && setSelectedDayDate(dateStr)}
                className={`min-h-[70px] sm:min-h-[90px] p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                  dayExpenses.length > 0 ? 'cursor-pointer' : ''
                } ${
                  isSelected
                    ? 'ring-2 ring-[#6332ec] bg-purple-50 border-[#6332ec] shadow-md shadow-purple-600/10 scale-[1.02]'
                    : isToday
                    ? 'border-purple-300 bg-purple-50/40'
                    : dayExpenses.length > 0
                    ? 'bg-slate-50/80 hover:bg-purple-50/50 border-slate-200'
                    : 'bg-white border-slate-100 text-slate-400'
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs sm:text-sm font-black ${
                      isToday
                        ? 'w-6 h-6 rounded-full bg-[#6332ec] text-white flex items-center justify-center shadow-sm'
                        : 'text-slate-800'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {dayExpenses.length > 0 && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded-md font-bold bg-white border border-slate-200 text-purple-700 shadow-2xs">
                      {dayExpenses.length}
                    </span>
                  )}
                </div>

                {/* Day Indicators */}
                {dayExpenses.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    <div
                      className={`text-[11px] sm:text-xs font-black truncate tracking-tight ${
                        allPaid
                          ? 'text-emerald-600'
                          : hasOverdue
                          ? 'text-rose-600'
                          : 'text-[#6332ec]'
                      }`}
                    >
                      {hideValues ? '••••' : formatBRL(totalAmount)}
                    </div>

                    <div className="flex items-center gap-1">
                      {allPaid ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      ) : hasOverdue ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      )}
                      <span className="text-[9px] text-slate-500 truncate hidden sm:inline font-semibold">
                        {allPaid ? 'Pago' : hasOverdue ? 'Atrasado' : 'A pagar'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details Card */}
      {selectedDayDate && (
        <div className="bg-white border border-slate-100 rounded-[28px] p-5 sm:p-6 shadow-md space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-base font-black text-slate-900 flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#6332ec]" />
                <span>Contas com vencimento em {formatISODateToBR(selectedDayDate)}</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedDayExpenses.length} conta{selectedDayExpenses.length !== 1 ? 's' : ''} nesta data
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDayDate(null)}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {selectedDayExpenses.map((e) => {
              const isPaid = e.status === 'paid';
              return (
                <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {/* Circle Check Toggle */}
                    <button
                      type="button"
                      onClick={() => onToggleStatus(e.id)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        isPaid
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'border-2 border-slate-300 hover:border-[#6332ec]'
                      }`}
                    >
                      {isPaid && <span className="text-xs font-bold">✓</span>}
                    </button>

                    {/* Small Image / Icon Badge */}
                    <div
                      className={`w-8 h-8 rounded-xl ${
                        e.iconBg || 'bg-purple-100 text-purple-800'
                      } flex items-center justify-center text-base shrink-0 shadow-2xs font-bold`}
                    >
                      {e.icon || '🧾'}
                    </div>

                    {(() => {
                      const progress = getInstallmentProgressInfo(e, expenses);
                      return (
                        <div
                          className="cursor-pointer"
                          onClick={() => onEdit?.(e)}
                          title="Toque para editar esta conta"
                        >
                          <span
                            className={`text-sm font-bold block ${
                              isPaid ? 'line-through text-slate-400' : 'text-slate-900 hover:text-[#6332ec]'
                            }`}
                          >
                            {progress.cleanTitle}
                          </span>

                          {/* Indicator PARCELA ATUAL / TOTAL DE PARCELAS below the name */}
                          {progress.isInstallment && (
                            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                              <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-purple-100 text-[#6332ec] text-[10px] font-black font-mono">
                                {progress.progressText}
                              </span>
                              {progress.isFullyPaid && (
                                <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                                  ✓ Paga
                                </span>
                              )}
                            </div>
                          )}

                          <span className="text-xs text-slate-400 block mt-0.5">
                            {e.category} • {e.paymentMethod}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-black ${
                        isPaid ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {hideValues ? '••••••' : formatBRL(e.amount)}
                    </span>

                    {/* Quick Edit and Delete buttons */}
                    <div className="flex items-center gap-0.5">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(e)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#6332ec] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="Editar esta conta"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Deseja realmente excluir "${e.description}"?`)) {
                              onDelete(e.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Excluir esta conta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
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
