import React from 'react';
import {
  X,
  Bell,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Volume2,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Expense } from '../types';
import { formatBRL } from '../lib/constants';
import {
  getUpcomingDueBills,
  formatDisplayDate,
  getDaysUntilDueDate,
  requestBrowserNotificationPermission,
  getNotificationPermissionStatus,
} from '../lib/notifications';
import { getInstallmentProgressInfo } from '../lib/installmentProgress';
import toast from 'react-hot-toast';

interface DueRemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
  onTogglePay: (expenseId: string) => void;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

export const DueRemindersModal: React.FC<DueRemindersModalProps> = ({
  isOpen,
  onClose,
  expenses,
  onTogglePay,
  hideValues = false,
  onToggleHideValues,
}) => {
  const { dueIn3Days, dueTodayOrTomorrow, overdue, totalUpcomingCount } = getUpcomingDueBills(expenses);
  const permissionStatus = getNotificationPermissionStatus();

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    const res = await requestBrowserNotificationPermission();
    if (res === 'granted') {
      toast.success('Notificações ativadas! Você receberá alertas no celular/computador.');
    } else if (res === 'denied') {
      toast.error('Permissão de notificação bloqueada no seu navegador.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Lembretes e Vencimentos</span>
                {totalUpcomingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-slate-950">
                    {totalUpcomingCount}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Acompanhe as contas que vencem em 3 dias ou nos próximos dias
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleHideValues && (
              <button
                type="button"
                onClick={onToggleHideValues}
                className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                  hideValues
                    ? 'bg-purple-950/70 border-purple-500/50 text-purple-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                }`}
                title={hideValues ? 'Mostrar valores' : 'Ocultar valores (olhinho)'}
              >
                {hideValues ? <EyeOff className="w-4 h-4 text-purple-400" /> : <Eye className="w-4 h-4 text-slate-400" />}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Permission Banner if not enabled */}
        {permissionStatus !== 'granted' && permissionStatus !== 'unsupported' && (
          <div className="p-3 bg-indigo-950/50 border-b border-indigo-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-indigo-200">
              <Volume2 className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Deseja receber alertas automáticos no celular quando faltar 3 dias?</span>
            </div>
            <button
              type="button"
              onClick={handleRequestPermission}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold whitespace-nowrap shadow-sm"
            >
              Ativar Alertas
            </button>
          </div>
        )}

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 no-scrollbar">
          {/* SECTION 1: VENCENDO EM EXATAMENTE 3 DIAS */}
          {dueIn3Days.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  ⏰ Faltam Exatamente 3 Dias para Vencer ({dueIn3Days.length})
                </span>
              </div>

              <div className="space-y-2">
                {dueIn3Days.map((exp) => {
                  const progress = getInstallmentProgressInfo(exp, expenses);
                  return (
                    <div
                      key={exp.id}
                      className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{progress.cleanTitle}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            Em 3 dias
                          </span>
                        </div>

                        {progress.isInstallment && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-purple-950 text-purple-300 border border-purple-800 text-[10px] font-black font-mono">
                              {progress.progressText}
                            </span>
                            {progress.isFullyPaid && (
                              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-800">
                                ✓ Totalmente Paga
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-3 text-xs text-slate-300 mt-0.5">
                          <span className="font-extrabold text-amber-300 text-sm">
                            {hideValues ? '••••••' : formatBRL(exp.amount)}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Calendar className="w-3 h-3" />
                            Vence em {formatDisplayDate(exp.dueDate)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePay(exp.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pagar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: VENCENDO HOJE / 1-2 DIAS */}
          {dueTodayOrTomorrow.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-rose-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  ⚠️ Vencendo Hoje ou em até 2 Dias ({dueTodayOrTomorrow.length})
                </span>
              </div>

              <div className="space-y-2">
                {dueTodayOrTomorrow.map((exp) => {
                  const days = getDaysUntilDueDate(exp.dueDate);
                  const label = days === 0 ? 'Vence HOJE!' : days === 1 ? 'Vence Amanhã!' : 'Em 2 dias';
                  const progress = getInstallmentProgressInfo(exp, expenses);

                  return (
                    <div
                      key={exp.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{progress.cleanTitle}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              days === 0
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            }`}
                          >
                            {label}
                          </span>
                        </div>

                        {progress.isInstallment && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-purple-950 text-purple-300 border border-purple-800 text-[10px] font-black font-mono">
                              {progress.progressText}
                            </span>
                            {progress.isFullyPaid && (
                              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-800">
                                ✓ Totalmente Paga
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-3 text-xs text-slate-300 mt-0.5">
                          <span className="font-bold text-white">{hideValues ? '••••••' : formatBRL(exp.amount)}</span>
                          <span>•</span>
                          <span className="text-slate-400">Vence em {formatDisplayDate(exp.dueDate)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePay(exp.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pagar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 3: VENCIDAS */}
          {overdue.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-rose-500 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  🚨 Contas Vencidas ({overdue.length})
                </span>
              </div>

              <div className="space-y-2">
                {overdue.map((exp) => {
                  const progress = getInstallmentProgressInfo(exp, expenses);
                  return (
                    <div
                      key={exp.id}
                      className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{progress.cleanTitle}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/40">
                            Vencida
                          </span>
                        </div>

                        {progress.isInstallment && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-purple-950 text-purple-300 border border-purple-800 text-[10px] font-black font-mono">
                              {progress.progressText}
                            </span>
                            {progress.isFullyPaid && (
                              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-800">
                                ✓ Totalmente Paga
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-3 text-xs text-slate-300 mt-0.5">
                          <span className="font-bold text-rose-300">{hideValues ? '••••••' : formatBRL(exp.amount)}</span>
                          <span>•</span>
                          <span className="text-slate-400">Venceu em {formatDisplayDate(exp.dueDate)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePay(exp.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pagar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {totalUpcomingCount === 0 && (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center">
              <Sparkles className="w-10 h-10 mb-2 text-emerald-400 opacity-60" />
              <p className="text-sm font-bold text-white">Tudo em dia!</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Você não possui contas vencendo em 3 dias nem pendências atrasadas no momento.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>O aplicativo avisa automaticamente com antecedência de 3 dias.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
