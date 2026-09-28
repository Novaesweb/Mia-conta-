import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Clock, AlertTriangle, X } from 'lucide-react';
import { Expense } from '../types';
import { formatBRL, formatISODateToBR, isOverdue, isDueToday, CATEGORY_COLORS } from '../lib/constants';

interface CalendarViewProps {
  currentMonthKey: string; // YYYY-MM
  expenses: Expense[];
  onToggleStatus: (id: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  currentMonthKey,
  expenses,
  onToggleStatus,
}) => {
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);

  const [yearStr, monthStr] = currentMonthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-12

  // Days in month
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = new Date(year, month, 0).getDate();

  // Group month expenses by day
  const expensesByDate: Record<string, Expense[]> = {};
  for (const exp of expenses) {
    if (exp.monthKey === currentMonthKey) {
      if (!expensesByDate[exp.dueDate]) {
        expensesByDate[exp.dueDate] = [];
      }
      expensesByDate[exp.dueDate].push(exp);
    }
  }

  const selectedDayExpenses = selectedDayDate ? expensesByDate[selectedDayDate] || [] : [];

  const weekDayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  return (
    <div className="space-y-3">
      {/* Calendar Grid Container */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-sm">
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-xs font-semibold text-slate-400">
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
              className="min-h-[75px] sm:min-h-[100px] rounded-2xl bg-slate-950/20 border border-slate-800/40 opacity-30"
            />
          ))}

          {/* Month days */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dayStr = String(dayNum).padStart(2, '0');
            const dateStr = `${currentMonthKey}-${dayStr}`;
            const dayExpenses = expensesByDate[dateStr] || [];

            const totalAmount = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
            const hasPending = dayExpenses.some((e) => e.status === 'pending');
            const hasOverdue = dayExpenses.some((e) => isOverdue(e.dueDate, e.status));
            const allPaid = dayExpenses.length > 0 && dayExpenses.every((e) => e.status === 'paid');
            const isToday = isDueToday(dateStr);
            const isSelected = selectedDayDate === dateStr;

            return (
              <div
                key={dateStr}
                onClick={() => dayExpenses.length > 0 && setSelectedDayDate(dateStr)}
                className={`min-h-[75px] sm:min-h-[100px] p-2 sm:p-2.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  dayExpenses.length > 0 ? 'cursor-pointer' : ''
                } ${
                  isSelected
                    ? 'ring-2 ring-indigo-500 bg-indigo-950/40 border-indigo-500/60 shadow-lg shadow-indigo-500/20 scale-[1.02]'
                    : isToday
                    ? 'border-indigo-500/50 bg-indigo-950/20'
                    : dayExpenses.length > 0
                    ? 'bg-slate-800/60 hover:bg-slate-800/90 border-slate-700/80'
                    : 'bg-slate-950/40 border-slate-800/50 text-slate-500'
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs sm:text-sm font-black ${
                      isToday
                        ? 'w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md'
                        : 'text-slate-200'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {dayExpenses.length > 0 && (
                    <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded-lg font-bold bg-slate-900 border border-slate-700 text-slate-300">
                      {dayExpenses.length}
                    </span>
                  )}
                </div>

                {/* Day Indicators */}
                {dayExpenses.length > 0 && (
                  <div className="mt-1 space-y-1">
                    <div
                      className={`text-xs sm:text-sm font-black truncate tracking-tight ${
                        allPaid
                          ? 'text-emerald-400'
                          : hasOverdue
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {formatBRL(totalAmount)}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {allPaid ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      ) : hasOverdue ? (
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      )}
                      <span className="text-[10px] text-slate-400 truncate hidden sm:inline font-semibold">
                        {allPaid ? 'Pago' : hasOverdue ? 'Atrasado' : 'Pendente'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details Modal / Drawer */}
      {selectedDayDate && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-indigo-400" />
                <span>Contas que vencem em {formatISODateToBR(selectedDayDate)}</span>
              </h4>
              <p className="text-xs text-slate-400">
                {selectedDayExpenses.length} despesa{selectedDayExpenses.length !== 1 ? 's' : ''} nesta data
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDayDate(null)}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80 max-h-60 overflow-y-auto">
            {selectedDayExpenses.map((exp) => {
              const overdue = isOverdue(exp.dueDate, exp.status);
              const isPaid = exp.status === 'paid';
              const catColor = CATEGORY_COLORS[exp.category] || CATEGORY_COLORS['Outros'];

              return (
                <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          isPaid ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {exp.description}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${catColor.badge}`}
                      >
                        {exp.category}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">{exp.paymentMethod}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-bold ${
                        isPaid ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {formatBRL(exp.amount)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleStatus(exp.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                        isPaid
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : overdue
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      <span>{isPaid ? 'Pago' : 'Pagar'}</span>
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
