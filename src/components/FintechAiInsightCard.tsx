import React, { useState, useEffect, useRef } from 'react';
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
  Sun,
  Coffee,
  Clock,
  Eye,
  EyeOff,
  BookOpen,
} from 'lucide-react';
import { Expense } from '../types';
import {
  formatBRL,
  MONTH_NAMES_PT,
  isOverdue,
  isDueToday,
  formatISODateToBR,
  IMPACT_AND_MOTIVATIONAL_PHRASES,
  MORNING_REMINDER_PHRASES,
  FAITH_AND_WISDOM_PHRASES,
} from '../lib/constants';
import { notifyFunnyOrMotivationalPhrase, getDaysUntilDueDate, sendBrowserNotification, playNotificationSound } from '../lib/notifications';
import toast from 'react-hot-toast';

interface FintechAiInsightCardProps {
  expenses: Expense[];
  currentMonthKey: string;
  onFilterPending?: () => void;
  onOpenCalendar?: () => void;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

export const FintechAiInsightCard: React.FC<FintechAiInsightCardProps> = ({
  expenses,
  currentMonthKey,
  onFilterPending,
  onOpenCalendar,
  hideValues = false,
  onToggleHideValues,
}) => {
  // Current active insight index: 0 (1 de 3), 1 (2 de 3), 2 (3 de 3)
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const pauseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [randomPhraseIndex, setRandomPhraseIndex] = useState<number>(() =>
    Math.floor(Math.random() * IMPACT_AND_MOTIVATIONAL_PHRASES.length)
  );

  const [morningPhraseIndex, setMorningPhraseIndex] = useState<number>(() =>
    Math.floor(Math.random() * MORNING_REMINDER_PHRASES.length)
  );

  const [faithPhraseIndex, setFaithPhraseIndex] = useState<number>(() =>
    Math.floor(Math.random() * FAITH_AND_WISDOM_PHRASES.length)
  );

  // Time calculations
  const now = new Date();
  const currentHour = now.getHours();
  const isMorning = currentHour >= 5 && currentHour < 12;

  const [yearStr, monthStr] = currentMonthKey.split('-');
  const monthIdx = parseInt(monthStr, 10) - 1;
  const shortMonthName = (MONTH_NAMES_PT[monthIdx] || 'OUT').slice(0, 3).toUpperCase();
  const currentDay = String(now.getDate()).padStart(2, '0');

  // Expenses calculations
  const pendingExpenses = expenses.filter((e) => e.status === 'pending');
  const pendingTotal = pendingExpenses.reduce((sum, e) => sum + e.amount, 0);
  const paidExpenses = expenses.filter((e) => e.status === 'paid');
  const paidTotal = paidExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalAmount = pendingTotal + paidTotal;
  const overdueExpenses = expenses.filter((e) => isOverdue(e.dueDate, e.status));
  const dueTodayExpenses = expenses.filter((e) => isDueToday(e.dueDate) && e.status === 'pending');
  const dueSoon3DaysExpenses = pendingExpenses.filter((e) => {
    const days = getDaysUntilDueDate(e.dueDate);
    return days > 0 && days <= 3;
  });
  const installmentCount = expenses.filter((e) => e.type === 'installment').length;

  const displayAmount = (val: number) => (hideValues ? '••••••' : formatBRL(val));

  // Next upcoming pending bill
  const nextPendingBill = [...pendingExpenses].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const nextBillDaysLeft = nextPendingBill ? getDaysUntilDueDate(nextPendingBill.dueDate) : null;

  const currentPhrase =
    IMPACT_AND_MOTIVATIONAL_PHRASES[randomPhraseIndex] || IMPACT_AND_MOTIVATIONAL_PHRASES[0];
  const morningReminder =
    MORNING_REMINDER_PHRASES[morningPhraseIndex] || MORNING_REMINDER_PHRASES[0];
  const currentFaithPhrase =
    FAITH_AND_WISDOM_PHRASES[faithPhraseIndex] || FAITH_AND_WISDOM_PHRASES[0];

  const TOTAL_SLIDES = 4;

  // Auto-rotate insights every 7 seconds smoothly
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % TOTAL_SLIDES);
    }, 7000);

    return () => clearInterval(timer);
  }, [isPaused]);

  // Clean timeout on unmount
  useEffect(() => {
    return () => {
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };
  }, []);

  const handleGoToIndex = (newIndex: number) => {
    setCurrentIndex(newIndex);
    setIsPaused(true);
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      setIsPaused(false);
    }, 9000);
  };

  const handleNext = () => {
    handleGoToIndex((currentIndex + 1) % TOTAL_SLIDES);
  };

  const handlePrev = () => {
    handleGoToIndex((currentIndex - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  };

  const handleShuffleFaith = () => {
    setIsPaused(true);
    const nextIdx = (faithPhraseIndex + 1 + Math.floor(Math.random() * (FAITH_AND_WISDOM_PHRASES.length - 1))) % FAITH_AND_WISDOM_PHRASES.length;
    setFaithPhraseIndex(nextIdx);
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => setIsPaused(false), 9000);
  };

  const handleNotifyFaith = () => {
    playNotificationSound('morning');
    sendBrowserNotification(`🙏 Palavra do Dia (${currentFaithPhrase.reference})`, {
      body: currentFaithPhrase.text,
      tag: `faith-${Date.now()}`,
    });
    toast(`${currentFaithPhrase.text} (${currentFaithPhrase.reference})`, {
      icon: '🙏',
      duration: 5000,
    });
  };

  const handleShufflePhrase = () => {
    setIsPaused(true);
    const nextIdx = Math.floor(Math.random() * IMPACT_AND_MOTIVATIONAL_PHRASES.length);
    setRandomPhraseIndex(nextIdx);
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => setIsPaused(false), 9000);
  };

  const handleShuffleMorning = () => {
    setIsPaused(true);
    const nextIdx = Math.floor(Math.random() * MORNING_REMINDER_PHRASES.length);
    setMorningPhraseIndex(nextIdx);
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => setIsPaused(false), 9000);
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
      // -------------------------------------------------------------
      // Insight 1: Diagnóstico das Contas do Mês + Bom Dia Matinal
      // -------------------------------------------------------------
      case 0: {
        // Priority 1: Overdue alert
        if (overdueExpenses.length > 0) {
          return (
            <div className="animate-in fade-in duration-200">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  <AlertCircle className="w-3 h-3 text-rose-500" />
                  <span>Atenção aos Juros</span>
                </span>
                <span className="text-[10px] font-semibold text-rose-600">
                  {overdueExpenses.length} atrasada{overdueExpenses.length > 1 ? 's' : ''}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
                Alerta: {overdueExpenses.length} conta{overdueExpenses.length > 1 ? 's' : ''} em atraso! 🚨
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
                Você tem <strong>{displayAmount(overdueExpenses.reduce((s, e) => s + e.amount, 0))}</strong> em atraso. Quite o quanto antes para não pagar juros ou multas desnecessárias!
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-3">
                {onFilterPending && (
                  <button
                    type="button"
                    onClick={onFilterPending}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-rose-600 hover:text-rose-700 transition-colors group cursor-pointer"
                  >
                    <span>Ver contas atrasadas</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          );
        }

        // Priority 1.5: Bills due TODAY or within the next 3 days
        if (dueTodayExpenses.length > 0 || dueSoon3DaysExpenses.length > 0) {
          const urgentList = dueTodayExpenses.length > 0 ? dueTodayExpenses : dueSoon3DaysExpenses;
          const urgentTotal = urgentList.reduce((s, e) => s + e.amount, 0);
          const isTodayAlert = dueTodayExpenses.length > 0;
          return (
            <div className="animate-in fade-in duration-200">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  <Clock className="w-3 h-3 text-amber-600" />
                  <span>{isTodayAlert ? 'Vence Hoje!' : 'Vence em Breve (3 dias)'}</span>
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
                {isTodayAlert
                  ? `Atenção: ${dueTodayExpenses.length} conta${dueTodayExpenses.length > 1 ? 's vencem' : ' vence'} HOJE! ⏰`
                  : `Fique ligado: ${dueSoon3DaysExpenses.length} conta${dueSoon3DaysExpenses.length > 1 ? 's vencem' : ' vence'} nos próximos 3 dias! 📅`}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
                Total próximo: <strong className="text-amber-700">{displayAmount(urgentTotal)}</strong>.
                {urgentList[0] && (
                  <span className="block mt-0.5 text-slate-700">
                    📌 Destaque: <strong>{urgentList[0].description}</strong> ({displayAmount(urgentList[0].amount)}) — {formatISODateToBR(urgentList[0].dueDate)}.
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-3">
                {onFilterPending && (
                  <button
                    type="button"
                    onClick={onFilterPending}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-700 hover:text-amber-800 transition-colors group cursor-pointer"
                  >
                    <span>Ver contas a vencer</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          );
        }

        // Priority 2: All bills paid
        if (expenses.length > 0 && pendingExpenses.length === 0) {
          return (
            <div className="animate-in fade-in duration-200">
              <div className="mb-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>100% Quitado</span>
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
                Parabéns! Todas as contas do mês quitadas! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
                Você liquidou todas as despesas deste mês ({displayAmount(paidTotal)}). Limite restaurado, mente tranquila e zero juros!
              </p>
            </div>
          );
        }

        // Priority 3: Morning greeting with bills reminder (5h to 12h)
        if (isMorning && pendingExpenses.length > 0) {
          return (
            <div className="animate-in fade-in duration-200">
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  <Coffee className="w-3 h-3 text-amber-600" />
                  <span>Lembrete Matinal</span>
                </span>
                <button
                  type="button"
                  onClick={handleShuffleMorning}
                  className="text-[10px] text-slate-400 hover:text-[#6332ec] font-semibold flex items-center gap-0.5 cursor-pointer ml-1"
                  title="Trocar mensagem de bom dia"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Trocar</span>
                </button>
              </div>

              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
                {morningReminder}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
                Você tem <strong>{pendingExpenses.length} conta{pendingExpenses.length > 1 ? 's' : ''}</strong> somando{' '}
                <strong className="text-[#6332ec]">{displayAmount(pendingTotal)}</strong> para pagar neste mês.
                {dueTodayExpenses.length > 0 && (
                  <span className="text-amber-700 font-bold block mt-0.5">
                    ⚡ {dueTodayExpenses.length} conta{dueTodayExpenses.length > 1 ? 's vencem' : ' vence'} hoje!
                  </span>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-3">
                {onFilterPending && (
                  <button
                    type="button"
                    onClick={onFilterPending}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#6332ec] hover:text-purple-700 transition-colors group cursor-pointer"
                  >
                    <span>Ver pendências de hoje</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          );
        }

        // Priority 4: Standard Pending Bills Insight
        return (
          <div className="animate-in fade-in duration-200">
            <div className="mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                <Clock className="w-3 h-3 text-purple-600" />
                <span>Contas a Pagar</span>
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              {installmentCount > 0
                ? 'As parcelas vieram te visitar. E não trouxeram presente 😂'
                : 'Tudo sob controle com as despesas do mês! 🎯'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
              {installmentCount > 0
                ? `${installmentCount} parcela${installmentCount > 1 ? 's somam' : ' soma'} ${displayAmount(
                    pendingTotal
                  )} neste mês. Você tem ${displayAmount(pendingTotal)} a pagar e nenhuma despesa vencida.`
                : `Você tem ${pendingExpenses.length} conta${pendingExpenses.length > 1 ? 's' : ''} somando ${displayAmount(
                    pendingTotal
                  )} a pagar neste mês e nenhuma despesa vencida.`}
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

      // -------------------------------------------------------------
      // Insight 2: Estratégia de Pagamento & Próximo Vencimento
      // -------------------------------------------------------------
      case 1: {
        const percentPaid = totalAmount > 0 ? Math.round((paidTotal / totalAmount) * 100) : 100;

        return (
          <div className="animate-in fade-in duration-200">
            <div className="mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                <TrendingUp className="w-3 h-3 text-indigo-600" />
                <span>Progresso do Mês ({percentPaid}%)</span>
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              Ritmo de Pagamentos & Economia 💡
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed font-medium">
              Você já quitou <strong className="text-emerald-600">{displayAmount(paidTotal)}</strong> ({percentPaid}% do total).
              {pendingTotal > 0 ? (
                <> Faltam <strong>{displayAmount(pendingTotal)}</strong> para zerar suas pendências.</>
              ) : (
                <> Todas as contas foram liquidadas com sucesso!</>
              )}
              {nextPendingBill && (
                <span className="block mt-1 text-slate-700">
                  📌 Próximo vencimento: <strong>{nextPendingBill.description}</strong> ({displayAmount(nextPendingBill.amount)}) em {formatISODateToBR(nextPendingBill.dueDate)}
                  {nextBillDaysLeft !== null && (
                    <span className="ml-1 font-bold text-[#6332ec]">
                      ({nextBillDaysLeft < 0
                        ? `atrasada há ${Math.abs(nextBillDaysLeft)} dia(s)`
                        : nextBillDaysLeft === 0
                        ? 'vence hoje!'
                        : nextBillDaysLeft === 1
                        ? 'vence amanhã!'
                        : `faltam ${nextBillDaysLeft} dias`})
                    </span>
                  )}.
                </span>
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

      // -------------------------------------------------------------
      // Insight 3: Palavra de Fé & Sabedoria (Frases Evangélicas)
      // -------------------------------------------------------------
      case 2: {
        return (
          <div className="animate-in fade-in duration-200">
            <div className="mb-1.5 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>Palavra de Fé & Sabedoria</span>
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                {currentFaithPhrase.reference}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug tracking-tight">
              &ldquo;{currentFaithPhrase.text}&rdquo;
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed font-medium">
              Que Deus abençoe suas finanças, seu trabalho e traga paz para o seu lar! 🙏✨
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleShuffleFaith}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Nova Palavra</span>
              </button>

              <button
                type="button"
                onClick={handleNotifyFaith}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <span>Receber Notificação</span>
              </button>
            </div>
          </div>
        );
      }

      // -------------------------------------------------------------
      // Insight 4: Pílula de Humor & Motivação (Mais de 80 Frases)
      // -------------------------------------------------------------
      case 3:
      default: {
        return (
          <div className="animate-in fade-in duration-200">
            <div className="mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                <Smile className="w-3.5 h-3.5 text-purple-600" />
                <span>Humor & Motivação Diária</span>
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
          {isMorning && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full ml-1">
              <Sun className="w-3 h-3 text-amber-500" />
              <span>Manhã</span>
            </span>
          )}
        </div>

        {/* Carousel Switcher: Eye Toggle, Left Arrow, Clickable "X de 3", Right Arrow, and Dots */}
        <div className="flex items-center gap-1.5">
          {onToggleHideValues && (
            <button
              type="button"
              onClick={onToggleHideValues}
              className={`p-1 rounded-lg border text-xs font-semibold flex items-center transition-all cursor-pointer ${
                hideValues
                  ? 'bg-purple-100 border-purple-300 text-[#6332ec]'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-[#6332ec] hover:border-purple-300'
              }`}
              title={hideValues ? 'Mostrar valores' : 'Ocultar valores (olhinho)'}
            >
              {hideValues ? <EyeOff className="w-3.5 h-3.5 text-[#6332ec]" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={handlePrev}
            className="p-1 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors active:scale-90 cursor-pointer"
            title="Dica anterior"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Clickable 1 de 4 Badge: Cycles to next tip when clicked */}
          <button
            type="button"
            onClick={handleNext}
            className="px-2.5 py-0.5 rounded-full bg-purple-100/90 hover:bg-purple-200 text-[#6332ec] text-xs font-black transition-all cursor-pointer shadow-2xs active:scale-95"
            title="Clique para alternar entre as 4 dicas (muda automaticamente)"
          >
            {currentIndex + 1} de {TOTAL_SLIDES}
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="p-1 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors active:scale-90 cursor-pointer"
            title="Próxima dica"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Dots Indicator: Click any dot to view that insight */}
          <div className="flex items-center gap-1 ml-1">
            {[0, 1, 2, 3].map((dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => handleGoToIndex(dotIdx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  dotIdx === currentIndex
                    ? 'w-5 bg-[#6332ec] shadow-xs'
                    : 'w-2 bg-slate-200 hover:bg-purple-300'
                }`}
                title={`Ir para dica ${dotIdx + 1} de ${TOTAL_SLIDES}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-start justify-between gap-4">
        {/* Left: Dynamic Insight Content (Changes automatically & on click) */}
        <div className="flex-1 min-w-0 transition-opacity duration-300">
          {renderInsightContent()}
        </div>

        {/* Right: Calendar 3D-styled Badge (Clicking opens calendar view) */}
        <button
          type="button"
          onClick={onOpenCalendar}
          className="shrink-0 w-18 h-20 sm:w-20 sm:h-22 rounded-2xl bg-white border-2 border-slate-100 shadow-md flex flex-col overflow-hidden hover:scale-105 active:scale-95 transition-all cursor-pointer text-left group"
          title="Clique para abrir o Calendário"
        >
          <div className="bg-[#6332ec] text-white text-[10px] sm:text-xs font-black py-1 text-center tracking-wider group-hover:bg-purple-700 transition-colors">
            {shortMonthName}
          </div>
          <div className="flex-1 flex items-center justify-center bg-slate-50/50">
            <span className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight group-hover:text-[#6332ec] transition-colors">
              {currentDay}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};
