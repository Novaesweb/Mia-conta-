import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  Copy,
  Trash2,
  MessageCircle,
  CheckCircle2,
  RefreshCw,
  Terminal,
  ShieldAlert,
  Info,
} from 'lucide-react';
import {
  getStoredErrorLogs,
  clearErrorLogs,
  formatLogsForSupport,
  AppErrorLog,
} from '../lib/errorLogger';
import { getWhatsAppDirectLink, ADMIN_TI_WHATSAPP, formatPhoneDisplay } from '../lib/accountRequests';
import toast from 'react-hot-toast';

interface ErrorLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ErrorLogModal: React.FC<ErrorLogModalProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<AppErrorLog[]>([]);
  const [selectedLog, setSelectedLog] = useState<AppErrorLog | null>(null);

  const loadLogs = () => {
    const list = getStoredErrorLogs();
    setLogs(list);
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
      setSelectedLog(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyLogs = async () => {
    const text = formatLogsForSupport();
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Logs copiados! Envie para a equipe de TI.', { icon: '📋' });
    } catch {
      toast.error('Não foi possível copiar para a área de transferência.');
    }
  };

  const handleClear = () => {
    if (window.confirm('Deseja realmente limpar o histórico de erros do sistema?')) {
      clearErrorLogs();
      loadLogs();
      setSelectedLog(null);
      toast.success('Histórico de erros limpo com sucesso.');
    }
  };

  const handleSendWhatsApp = () => {
    const text = formatLogsForSupport();
    const url = getWhatsAppDirectLink(ADMIN_TI_WHATSAPP, text);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-purple-100 rounded-3xl p-5 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] flex flex-col relative text-left">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 border border-purple-200 text-[#6332ec] flex items-center justify-center">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Central de Erros & Diagnóstico TI
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Códigos de erro do sistema e relatório para suporte técnico
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice Info Banner */}
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-tight">
            <strong>Precisa de ajuda com algum erro?</strong>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Informe o <strong>Código do Erro (ex: ERR-AUTH-001)</strong> para a equipe de TI ou clique em &quot;Chamar TI no WhatsApp&quot; abaixo para enviar os detalhes técnicos.
            </p>
          </div>
        </div>

        {/* Logs List Area */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-[220px] max-h-[340px] pr-1">
          {logs.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto opacity-70" />
              <p className="text-xs font-semibold text-slate-600">
                Nenhum erro recente registrado no sistema!
              </p>
              <p className="text-[11px] text-slate-400">
                O aplicativo está operando normalmente e sem falhas registradas.
              </p>
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                onClick={() => setSelectedLog(selectedLog?.id === log.id ? null : log)}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                  selectedLog?.id === log.id
                    ? 'border-[#6332ec] bg-purple-50/70 shadow-sm'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 text-[10px]">
                    {log.code}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString('pt-BR')} (
                    {new Date(log.timestamp).toLocaleDateString('pt-BR')})
                  </span>
                </div>

                <p className="font-semibold text-slate-800 mt-1.5">{log.title}</p>

                {selectedLog?.id === log.id && log.details && (
                  <div className="mt-2 pt-2 border-t border-purple-200/60 font-mono text-[10px] text-slate-600 bg-white p-2 rounded-lg break-all whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {log.details}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="w-full sm:flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chamar TI no WhatsApp ({formatPhoneDisplay(ADMIN_TI_WHATSAPP)})</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLogs}
            disabled={logs.length === 0}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-[#6332ec] font-bold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copiar Logs</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={logs.length === 0}
            className="w-full sm:w-auto p-2.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-30 cursor-pointer"
            title="Limpar histórico de erros"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
