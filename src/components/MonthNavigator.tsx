import React from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import { MONTH_NAMES_PT } from '../lib/constants';

interface MonthNavigatorProps {
  currentMonthKey: string; // YYYY-MM
  onMonthChange: (newMonthKey: string) => void;
  pendingCount?: number;
  overdueCount?: number;
}

export const MonthNavigator: React.FC<MonthNavigatorProps> = ({
  currentMonthKey,
  onMonthChange,
  pendingCount = 0,
  overdueCount = 0,
}) => {
  const [yearStr, monthStr] = currentMonthKey.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1; // 0-11

  const today = new Date();
  const todayMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const isCurrentMonth = currentMonthKey === todayMonthKey;

  const handlePrevMonth = () => {
    const d = new Date(year, monthIndex - 1, 1);
    const newY = d.getFullYear();
    const newM = String(d.getMonth() + 1).padStart(2, '0');
    onMonthChange(`${newY}-${newM}`);
  };

  const handleNextMonth = () => {
    const d = new Date(year, monthIndex + 1, 1);
    const newY = d.getFullYear();
    const newM = String(d.getMonth() + 1).padStart(2, '0');
    onMonthChange(`${newY}-${newM}`);
  };

  const handleGoCurrentMonth = () => {
    onMonthChange(todayMonthKey);
  };

  const handleSelectMonth = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedMonth = e.target.value;
    onMonthChange(`${year}-${selectedMonth}`);
  };

  const handleSelectYear = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedYear = e.target.value;
    onMonthChange(`${selectedYear}-${monthStr}`);
  };

  const baseYear = today.getFullYear();
  const years = Array.from({ length: 8 }, (_, i) => baseYear - 3 + i);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/95 border border-slate-800 p-3 sm:p-4 rounded-2xl shadow-md backdrop-blur-md">
      {/* Month & Year Title & Quick Chevrons (Larger & Prominent) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all active:scale-95 border border-slate-700 shadow-sm"
          title="Mês Anterior"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="flex items-center gap-2 px-1 sm:px-3">
          <CalendarIcon className="w-5 h-5 text-indigo-400 shrink-0 hidden xs:block" />
          <span className="text-lg sm:text-xl font-black text-white tracking-tight">
            {MONTH_NAMES_PT[monthIndex]} <span className="text-indigo-400 font-extrabold">{year}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className="p-2 sm:p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all active:scale-95 border border-slate-700 shadow-sm"
          title="Próximo Mês"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Selectors and Today Button */}
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
        {/* Month Dropdown */}
        <select
          value={monthStr}
          onChange={handleSelectMonth}
          className="bg-slate-800 border border-slate-700 text-white font-semibold text-xs sm:text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 transition-colors shadow-inner"
        >
          {MONTH_NAMES_PT.map((m, idx) => (
            <option key={m} value={String(idx + 1).padStart(2, '0')}>
              {m}
            </option>
          ))}
        </select>

        {/* Year Dropdown */}
        <select
          value={year}
          onChange={handleSelectYear}
          className="bg-slate-800 border border-slate-700 text-white font-semibold text-xs sm:text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 transition-colors shadow-inner"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        {/* Current Month Button if navigated away */}
        {!isCurrentMonth ? (
          <button
            type="button"
            onClick={handleGoCurrentMonth}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/35 text-xs sm:text-sm font-bold transition-all active:scale-95 shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Voltar p/ Hoje</span>
          </button>
        ) : (
          <span className="text-xs font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl shadow-sm">
            ✨ Mês Atual
          </span>
        )}
      </div>
    </div>
  );
};
