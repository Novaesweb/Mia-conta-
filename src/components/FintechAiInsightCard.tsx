import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Smile,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { Expense } from '../types';
import {
  formatBRL,
  MONTH_NAMES_PT,
  isOverdue,
  IMPACT_AND_MOTIVATIONAL_PHRASES,
} from '../lib/constants';
import { notifyFunnyOrMotivationalPhrase } from '../lib/notifications';
import toast from 'react-hot-toast';

interface FintechAiInsightCardProps {
  expenses: Expense[];
  currentMonthKey: string;
  onFilterPending?: () => void;
  onOpenCalendar?: () => void;
}

export const FintechAiInsightCard: React.FC<FintechAiInsightCardProps> = ({
  expenses,
  currentMonthKey,
  onFilterPending,
  onOpenCalendar,
}) => {
  // Current active insight index: 0 (1 de 3), 1 (2 de 3), 2 (3 de 3)
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [randomPhraseIndex, setRandomPhraseIndex] = useState<number>(() =>
    Math.floor(Math.random() * IMPACT_AND_MOTIVATIONAL_PHRASES.length)
  );

  const [yearStr, monthStr] = currentMonthKey.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  const shortMonthName = (MONTH_NAMES_PT[monthIdx] || 'OUT').slice(0, 3).toUpperCase();
  const currentDay = String(new Date().getDate()).padStart(2, '0');

  const pendingExpenses = expenses.filter((e) => e.status === 'pending');
  const pendingTotal = pendingExpenses.reduce((sum, e) => sum + e.amount, 0);
  const paidExpenses = expenses.filter((e) => e.status === 'paid');
  const paidTotal = paidExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalAmount = pendingTotal + paidTotal;
  const overdueExpenses = expenses.filter((e) => isOverdue(e.dueDate, e.status));
  const installmentCount = expenses.filter((e) => e.type === 'installment').length;

  const currentPhrase = IMPACT_AND_MOTIVATIONAL_PHRASES[randomPhraseIndex] || IMPACT_AND_MOTIVATIONAL_PHRASES[0];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % 3);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + 3) % 3);
  };

  const handleShufflePhrase = () => {
    const nextIdx = Math.floor(Math.random() * IMPACT_AND_MOTIVATIONAL_PHRASES.length);
    setRandomPhraseIndex(nextIdx);
  };

  const handleNotifyPhrase = () => {
    const text = notifyFunnyOrMotivationalPhrase();
    toast(text, {
      icon: '😂',
      style: {
        background: '#ffffff',
        color: '#1e1b4b',
        fontWeight: 'bold',
        fontSize: '13px',
        border: '1px solid #e0e7ff',
      },
      duration: 5000,
    });
  };

  // Content for each of the 3 insights
  const renderInsightContent = () => {
    switch (currentIndex) {
      // Insight 1: Diagnóstico das Contas do Mês
      case 0: {
        let title = 'As parcelas vieram te visitar. E não trouxeram presente 😂';
        let message = '';
        let statusBadge = null;

        if (overdueExpenses.length > 0) {
          title = `Atenção: você tem ${overdueExpenses.length} conta${overdueExpenses.length > 1 ? 's' : ''} em atraso! 🚨`;
          message = `Não deixe os juros acumularem. Quite o quanto antes para manter suas contas 100% em dia.`;
          statusBadge = (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
              <AlertCircle className="w-3 h-3" />
              <span>Atenção aos juros</span>
            </span>
          );
        } else if (pendingExpenses.length > 0) {
          if (installmentCount > 0) {
            title = 'As parcelas vieram te visitar. E não trouxeram presente 😂';
            message = `${installmentCount} parcela${installmentCount > 1 ? 's somam' : ' soma'} ${formatBRL(
              pendingTotal
            )} neste mês. Você tem ${formatBRL(pendingTotal)} a pagar e nenhuma despesa vencida.`;
          } else {
            title = 'Tudo sob controle por aqui! 🎯';
            message = `Você tem ${pendingExpenses.length} conta${pendingExpenses.length > 1 ? 's' : ''} somando ${formatBRL(
              pendingTotal
            )} a pagar neste mês e nenhuma despesa vencida.`;
          }
        } else {
          title = 'Parabéns! Todas as contas do mês quitadas! 🎉';
          message =
            'Você não possui nenhuma pendência ou despesa em aberto para este mês. Suas contas estão 100% em dia!';
          statusBadge = (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              <span>100% Quitado</span>
            </span>
          );
        }

        return (
          <div>
            {statusBadge && <div className="mb-1.5">{statusBadge}</div>}
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
              {message}
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              {pendingExpenses.length > 0 && onFilterPending && (
                <button
                  type="button"
                  onClick={onFilterPending}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#6332ec] hover:text-purple-700 transition-colors group cursor-pointer"
                >
                  <span>Ver pendências</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
            </div>
          </div>
        );
      }

      // Insight 2: Estratégia de Pagamento & Projeção
      case 1: {
        const percentPaid = totalAmount > 0 ? Math.round((paidTotal / totalAmount) * 100) : 100;

        return (
          <div>
            <div className="mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                <TrendingUp className="w-3 h-3" />
                <span>Progresso do Mês ({percentPaid}%)</span>
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              Ritmo de Pagamentos & Economia 💡
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
              Você já quitou <strong className="text-emerald-600">{formatBRL(paidTotal)}</strong> ({percentPaid}% do total previsto).
              {pendingTotal > 0 ? (
                <> Faltam ainda <strong>{formatBRL(pendingTotal)}</strong> para zerar suas pendências deste mês. Pagar em dia evita juros e libera limite!</>
              ) : (
                <> Todas as contas foram liquidadas com excelência!</>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#6332ec] hover:text-purple-700 transition-colors group cursor-pointer"
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>Ver no Calendário</span>
                </button>
              )}
            </div>
          </div>
        );
      }

      // Insight 3: Pílula de Humor & Motivação (Mais de 85 Frases)
      case 2:
      default: {
        return (
          <div>
            <div className="mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                <Smile className="w-3.5 h-3.5" />
                <span>Pílula de Humor & Motivação</span>
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              &ldquo;{currentPhrase.text}&rdquo;
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed font-medium">
              {currentPhrase.type === 'funny'
                ? 'Rir dos boletos é bom, mas pagar em dia é ainda melhor! 😂💸'
                : 'Mantenha a consistência: cada vitória financeira hoje constrói a sua tranquilidade amanhã! 🚀'}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleShufflePhrase}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#6332ec] bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Outra Frase</span>
              </button>

              <button
                type="button"
                onClick={handleNotifyPhrase}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <span>Enviar Notificação</span>
              </button>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="w-full bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-slate-100/90 relative overflow-hidden transition-all hover:shadow-md">
      {/* Header: Ping da IA & Interactive Navigation Controls */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100/80">
        <div className="flex items-center gap-1.5 text-purple-600 font-bold text-xs sm:text-sm">
          <Sparkles className="w-4 h-4 text-purple-600 fill-purple-100" />
          <span>Ping da IA</span>
        </div>

        {/* Carousel Switcher: Left Arrow, "X de 3", Right Arrow, and Dots */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="p-1 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors active:scale-90 cursor-pointer"
            title="Dica anterior"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Clickable 1 de 3 Badge */}
          <button
            type="button"
            onClick={handleNext}
            className="px-2.5 py-0.5 rounded-full bg-purple-100/80 hover:bg-purple-200 text-[#6332ec] text-xs font-black transition-all cursor-pointer"
            title="Clique para alternar entre as 3 dicas"
          >
            {currentIndex + 1} de 3
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="p-1 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors active:scale-90 cursor-pointer"
            title="Próxima dica"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Dots Indicator */}
          <div className="flex items-center gap-1 ml-1">
            {[0, 1, 2].map((dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => setCurrentIndex(dotIdx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  dotIdx === currentIndex ? 'w-4 bg-[#6332ec]' : 'w-1.5 bg-slate-200 hover:bg-slate-300'
                }`}
                title={`Ir para dica ${dotIdx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-start justify-between gap-4">
        {/* Left: Dynamic Insight Content (Changes when navigating between 1, 2, 3) */}
        <div className="flex-1 min-w-0">{renderInsightContent()}</div>

        {/* Right: Calendar 3D-styled Badge (matching screenshot OUT 01) */}
        <div className="shrink-0 w-18 h-20 sm:w-20 sm:h-22 rounded-2xl bg-white border-2 border-slate-100 shadow-md flex flex-col overflow-hidden">
          <div className="bg-[#6332ec] text-white text-[10px] sm:text-xs font-black py-1 text-center tracking-wider">
            {shortMonthName}
          </div>
          <div className="flex-1 flex items-center justify-center bg-slate-50/50">
            <span className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
              {currentDay}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
