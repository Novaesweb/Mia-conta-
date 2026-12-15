import React, { useState, useEffect } from 'react';
import { Bell, Clock, X, Volume2, Sun, ShieldCheck } from 'lucide-react';
import {
  requestBrowserNotificationPermission,
  refreshNativeNotificationPermission,
  hasAskedNotificationPermission,
  markNotificationPromptHandled,
  getExactAlarmPermissionStatus,
  openExactAlarmSettings,
  playNotificationSound,
} from '../lib/notifications';
import { isAndroidNativeApp } from '../lib/appUpdater';
import toast from 'react-hot-toast';

interface NotificationPermissionPromptProps {
  onPermissionChange?: (permission: NotificationPermission) => void;
}

export const NotificationPermissionPrompt: React.FC<NotificationPermissionPromptProps> = ({
  onPermissionChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [testingAudio, setTestingAudio] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    // Wait for real OS permission check before deciding whether to show the prompt once
    refreshNativeNotificationPermission().then((status) => {
      if (cancelled) return;
      if (status === 'granted' || hasAskedNotificationPermission()) {
        return;
      }
      if (status === 'default') {
        timer = setTimeout(() => {
          if (!cancelled) setIsOpen(true);
        }, 500);
      }
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!isOpen) return null;

  const handleTestSound = () => {
    setTestingAudio(true);
    playNotificationSound('morning');
    toast.success('Tocando som de notificação!', { icon: '🎵' });
    setTimeout(() => setTestingAudio(false), 1200);
  };

  const handleAccept = async () => {
    markNotificationPromptHandled();
    playNotificationSound('morning');
    const permission = await requestBrowserNotificationPermission();
    setIsOpen(false);
    if (onPermissionChange) {
      onPermissionChange(permission);
    }

    if (permission === 'granted') {
      if (isAndroidNativeApp()) {
        const exactStatus = await getExactAlarmPermissionStatus();
        if (exactStatus === 'denied') {
          toast('Ative "Alarmes e lembretes" para o Contas em Dia na tela que vai abrir, para avisar com a tela bloqueada!', {
            icon: '⏰',
            duration: 6000,
          });
          await openExactAlarmSettings();
          return;
        }
      }
      toast.success('Notificações de tela bloqueada ativadas no celular!', { icon: '🔔' });
    } else {
      toast('Você pode ativar depois nas Configurações do celular ou do aplicativo.', { icon: '⚙️' });
    }
  };

  const handleDismiss = () => {
    markNotificationPromptHandled();
    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200 text-left">
      <div className="w-full max-w-sm bg-white rounded-[32px] p-6 shadow-2xl border border-purple-100 relative overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* Background glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-100 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Big Bell / Sun Icon */}
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#6833e4] to-[#7942f7] text-white flex items-center justify-center mx-auto shadow-xl shadow-purple-600/30 mb-3.5">
          <div className="relative">
            <Bell className="w-8 h-8" />
            <Sun className="w-4 h-4 text-amber-300 absolute -top-1 -right-1" />
          </div>
        </div>

        <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug text-center">
          Ativar Notificações no Celular
        </h3>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed text-center font-normal">
          Libere uma única vez no Android para receber avisos mesmo com a tela bloqueada:
        </p>

        {/* Feature bullets */}
        <div className="bg-purple-50/80 border border-purple-100 rounded-2xl p-3.5 mt-3.5 space-y-2 text-xs text-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sun className="w-3.5 h-3.5" />
            </div>
            <div>
              <strong className="block text-slate-900 font-bold">Bom Dia Diário na Tela Bloqueada</strong>
              <span className="text-[11px] text-slate-500">Mensagem e resumo das contas toda manhã.</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="w-3.5 h-3.5" />
            </div>
            <div>
              <strong className="block text-slate-900 font-bold">Aviso 3 Dias Antes de Vencer</strong>
              <span className="text-[11px] text-slate-500">Lembrete antecipado para nunca pagar juros.</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <strong className="block text-slate-900 font-bold">Funciona Offline & Bloqueado</strong>
              <span className="text-[11px] text-slate-500">Disparado direto pelo sistema do celular.</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleAccept}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#6332ec] hover:bg-[#5225d3] text-white font-black text-sm shadow-xl shadow-purple-600/30 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>Ativar Direto no Celular</span>
          </button>

          <button
            type="button"
            onClick={handleTestSound}
            className="w-full py-2 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#6332ec] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{testingAudio ? 'Tocando Som...' : 'Ouvir Som da Notificação'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-1.5 text-slate-400 hover:text-slate-600 font-semibold text-xs transition-colors cursor-pointer text-center block"
          >
            Agora não (não perguntar de novo)
          </button>
        </div>
      </div>
    </div>
  );
};
