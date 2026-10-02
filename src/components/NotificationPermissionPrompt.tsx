import React, { useState, useEffect } from 'react';
import { Bell, Sparkles, Check, Clock, X } from 'lucide-react';
import {
  requestBrowserNotificationPermission,
  getNotificationPermissionStatus,
} from '../lib/notifications';

interface NotificationPermissionPromptProps {
  onPermissionChange?: (permission: NotificationPermission) => void;
}

export const NotificationPermissionPrompt: React.FC<NotificationPermissionPromptProps> = ({
  onPermissionChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Check permission on mount
    const status = getNotificationPermissionStatus();
    if (status === 'default') {
      // Prompt user as soon as they enter the site
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  if (!isOpen) return null;

  const handleAccept = async () => {
    const permission = await requestBrowserNotificationPermission();
    setIsOpen(false);
    if (onPermissionChange) {
      onPermissionChange(permission);
    }
  };

  const handleDismiss = () => {
    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-sm bg-white rounded-[32px] p-6 shadow-2xl border border-purple-100 text-center relative overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300">
        {/* Background purple ambient glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-100 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Big Bell Icon with Purple Gradient */}
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#6833e4] to-[#7942f7] text-white flex items-center justify-center mx-auto shadow-xl shadow-purple-600/30 mb-4 animate-bounce">
          <Bell className="w-8 h-8" />
        </div>

        <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug">
          Ativar Notificações de Contas?
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed font-normal">
          Fique no controle absoluto e nunca mais pague juros por esquecimento:
        </p>

        {/* Feature bullets */}
        <div className="bg-purple-50/70 border border-purple-100/80 rounded-2xl p-3.5 mt-4 text-left space-y-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Clock className="w-3 h-3" />
            </div>
            <span className="font-semibold">Avisos 3 dias antes do vencimento</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span className="font-semibold">Confirmação ao cadastrar ou quitar dívidas</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3 h-3" />
            </div>
            <span className="font-semibold">Frases engraçadas e motivacionais diárias</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={handleAccept}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#6332ec] hover:bg-[#5225d3] text-white font-black text-sm shadow-xl shadow-purple-600/30 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>Permitir Notificações</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-2.5 px-4 rounded-2xl bg-transparent hover:bg-slate-100 text-slate-400 hover:text-slate-600 font-semibold text-xs transition-colors"
          >
            Agora não, depois
          </button>
        </div>
      </div>
    </div>
  );
};
