import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Pencil, Check, X, Sparkles, Eye, EyeOff } from 'lucide-react';
import { MONTH_NAMES_PT, formatBRL } from '../lib/constants';

interface FintechHeroCardProps {
  currentMonthKey: string; // YYYY-MM
  onMonthChange: (newMonthKey: string) => void;
  totalExpenses: number;
  paidTotal: number;
  pendingTotal: number;
  monthlyLimit: number;
  onUpdateLimit: (newLimit: number) => void;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

export const FintechHeroCard: React.FC<FintechHeroCardProps> = ({
  currentMonthKey,
  onMonthChange,
  totalExpenses,
  paidTotal,
  pendingTotal,
  monthlyLimit,
  onUpdateLimit,
  hideValues = false,
  onToggleHideValues,
}) => {
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [tempLimit, setTempLimit] = useState(monthlyLimit ? String(monthlyLimit) : '7000');
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);

  const [yearStr, monthStr] = currentMonthKey.split('-');
  const currentYear = parseInt(yearStr, 10);
  const currentMonthIdx = parseInt(monthStr, 10) - 1; // 0-11
  const monthName = MONTH_NAMES_PT[currentMonthIdx] || 'Mês';

  // Modal year selector state
  const [modalYear, setModalYear] = useState<number>(currentYear);

  // Keep modalYear in sync when currentYear changes
  React.useEffect(() => {
    setModalYear(currentYear);
  }, [currentYear]);

  // Navigate to previous month
  const handlePrevMonth = () => {
    let newMonth = currentMonthIdx - 1;
    let newYear = currentYear;
    if (newMonth < 0) {
      newMonth = 11;
      newYear -= 1;
    }
    const key = `${newYear}-${String(newMonth + 1).padStart(2, '0')}`;
    onMonthChange(key);
  };

  // Navigate to next month
  const handleNextMonth = () => {
    let newMonth = currentMonthIdx + 1;
    let newYear = currentYear;
    if (newMonth > 11) {
      newMonth = 0;
      newYear += 1;
    }
    const key = `${newYear}-${String(newMonth + 1).padStart(2, '0')}`;
    onMonthChange(key);
  };

  // Select today's month
  const handleGoToCurrentMonth = () => {
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    onMonthChange(key);
    setIsMonthModalOpen(false);
  };

  // Percentage of limit used
  const limitValue = monthlyLimit > 0 ? monthlyLimit : 7000;
  const percentageUsed = Math.min(100, Math.round((totalExpenses / limitValue) * 100));

  // Circular progress calculations for SVG
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentageUsed / 100) * circumference;

  const handleSaveLimit = () => {
    const val = parseFloat(tempLimit.replace(',', '.'));
    if (!isNaN(val) && val > 0) {
      onUpdateLimit(val);
    }
    setIsEditingLimit(false);
  };

  return (
    <>
      <div className="relative w-full rounded-[32px] p-6 text-white bg-gradient-to-br from-[#6833e4] via-[#6332ec] to-[#7942f7] shadow-xl shadow-purple-600/25 overflow-hidden transition-all">
        {/* Subtle background glow */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-12 w-48 h-48 bg-purple-900/30 rounded-full blur-2xl pointer-events-none" />

        {/* Top Row: Quick Month Switcher & Circular Progress Ring */}
        <div className="flex items-start justify-between relative z-10">
          {/* Quick Month Switcher with Left/Right chevrons */}
          <div className="flex items-center gap-1 bg-white/15 backdrop-blur-md p-1 rounded-2xl border border-white/20 shadow-sm">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-white/20 text-white active:scale-90 transition-all cursor-pointer"
              title="Mês Anterior"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={() => setIsMonthModalOpen(true)}
              className="px-2.5 py-1 text-sm sm:text-base font-black text-white hover:text-purple-100 transition-colors flex items-center gap-1.5 active:scale-95 cursor-pointer"
              title="Clique para escolher qualquer mês e ano"
            >
              <Calendar className="w-3.5 h-3.5 opacity-80" />
              <span>{monthName} {currentYear}</span>
            </button>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-white/20 text-white active:scale-90 transition-all cursor-pointer"
              title="Próximo Mês"
            >
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Circular Progress Ring (Exact match to screenshot) */}
          <div className="relative flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              {/* Background Circle */}
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="currentColor"
                strokeWidth="5"
                className="text-white/20"
                fill="transparent"
              />
              {/* Progress Stroke */}
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="white"
                strokeWidth="5"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-sm font-black leading-none text-white">{percentageUsed}%</span>
              <span className="text-[9px] font-medium text-purple-200 mt-0.5 leading-none">do limite</span>
            </div>
          </div>
        </div>

        {/* Total Previsto & Big Value with Eye Toggle */}
        <div className="mt-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-purple-200 text-xs sm:text-sm font-medium">Total previsto</span>
            {onToggleHideValues && (
              <button
                type="button"
                onClick={onToggleHideValues}
                className="p-1 rounded-full hover:bg-white/20 text-purple-200 hover:text-white transition-all active:scale-90 cursor-pointer"
                title={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
              >
                {hideValues ? <EyeOff className="w-4 h-4 text-purple-300" /> : <Eye className="w-4 h-4" />}
              </button>
            )}
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-0.5">
            {hideValues ? '••••••••' : formatBRL(totalExpenses)}
          </div>
        </div>

        {/* Pago e A Pagar Row */}
        <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-white/15 relative z-10">
          <div>
            <span className="text-purple-200 text-xs font-medium block">Pago</span>
            <span className="text-base sm:text-lg font-black text-white mt-0.5 block truncate">
              {hideValues ? '••••••' : formatBRL(paidTotal)}
            </span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-purple-200 text-xs font-medium">A pagar (Devendo)</span>
              {onToggleHideValues && (
                <button
                  type="button"
                  onClick={onToggleHideValues}
                  className="p-0.5 rounded-full hover:bg-white/20 text-purple-200 hover:text-white transition-all active:scale-90 cursor-pointer"
                  title={hideValues ? 'Mostrar quanto estou devendo' : 'Ocultar quanto estou devendo (olhinho)'}
                >
                  {hideValues ? <EyeOff className="w-3.5 h-3.5 text-purple-300" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
            <span className="text-base sm:text-lg font-black text-white mt-0.5 block truncate">
              {hideValues ? '••••••' : formatBRL(pendingTotal)}
            </span>
          </div>
        </div>

        {/* Bottom Pill: Limite Mensal (Editable) */}
        <div className="mt-4 relative z-10">
          {isEditingLimit ? (
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-md p-1.5 rounded-2xl">
              <span className="text-xs font-semibold pl-2">R$</span>
              <input
                type="number"
                value={tempLimit}
                onChange={(e) => setTempLimit(e.target.value)}
                placeholder="7000"
                className="w-full bg-transparent text-white font-bold text-sm focus:outline-none placeholder-purple-200"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveLimit}
                className="p-1 rounded-xl bg-white text-purple-700 hover:bg-purple-100 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditingLimit(false)}
                className="p-1 rounded-xl bg-white/20 text-white hover:bg-white/30 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTempLimit(String(limitValue));
                setIsEditingLimit(true);
              }}
              className="w-full py-2 px-4 rounded-2xl bg-white/15 hover:bg-white/20 backdrop-blur-md text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-98 cursor-pointer"
              title="Clique para editar o limite mensal"
            >
              <span>Limite mensal: {hideValues ? '••••••' : formatBRL(limitValue)}</span>
              <Pencil className="w-3 h-3 text-purple-200" />
            </button>
          )}
        </div>
      </div>

      {/* Clean Month Selection Modal (Rendered outside card to prevent any clipping/overlap) */}
      {isMonthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-[28px] p-5 sm:p-6 shadow-2xl border border-purple-100 text-slate-800 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6332ec] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 leading-tight">
                    Mudar de Mês
                  </h3>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Selecione o mês desejado
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMonthModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Year Selector */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-2xl p-1.5 mt-4">
              <button
                type="button"
                onClick={() => setModalYear((y) => y - 1)}
                className="p-1.5 rounded-xl hover:bg-white hover:shadow-sm text-slate-600 transition-all cursor-pointer"
                title="Ano Anterior"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              </button>

              <span className="text-sm font-black text-slate-900 tracking-wider">
                {modalYear}
              </span>

              <button
                type="button"
                onClick={() => setModalYear((y) => y + 1)}
                className="p-1.5 rounded-xl hover:bg-white hover:shadow-sm text-slate-600 transition-all cursor-pointer"
                title="Próximo Ano"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* 12 Months Grid */}
            <div className="grid grid-cols-3 gap-2 mt-4">
              {MONTH_NAMES_PT.map((mName, idx) => {
                const mKey = `${modalYear}-${String(idx + 1).padStart(2, '0')}`;
                const isSelected = mKey === currentMonthKey;

                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => {
                      onMonthChange(mKey);
                      setIsMonthModalOpen(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                      isSelected
                        ? 'bg-[#6332ec] text-white shadow-md shadow-purple-600/30 ring-2 ring-purple-600/20'
                        : 'bg-slate-100/80 text-slate-700 hover:bg-purple-50 hover:text-[#6332ec]'
                    }`}
                  >
                    {mName.slice(0, 3)}
                  </button>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleGoToCurrentMonth}
                className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#6332ec] text-xs font-bold transition-colors cursor-pointer"
              >
                Mês Atual (Hoje)
              </button>

              <button
                type="button"
                onClick={() => setIsMonthModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
