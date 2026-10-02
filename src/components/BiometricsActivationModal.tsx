import React, { useState } from 'react';
import { Fingerprint, ShieldCheck, X, Sparkles } from 'lucide-react';
import { registerBiometrics, setBiometricsPromptDismissed } from '../lib/biometrics';
import toast from 'react-hot-toast';

interface BiometricsActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  pin: string;
  user: {
    id: string;
    name: string;
    whatsapp?: string;
    isAdmin: boolean;
  };
  onSuccess?: () => void;
}

export const BiometricsActivationModal: React.FC<BiometricsActivationModalProps> = ({
  isOpen,
  onClose,
  pin,
  user,
  onSuccess,
}) => {
  const [isActivating, setIsActivating] = useState(false);
  const [dontAskAgain, setDontAskAgain] = useState(false);

  if (!isOpen) return null;

  const handleActivate = async () => {
    setIsActivating(true);
    try {
      const res = await registerBiometrics(pin, user);
      if (res.success) {
        toast.success('Desbloqueio por biometria ativado com sucesso!', {
          icon: '🔐',
          duration: 3500,
        });
        onSuccess?.();
        onClose();
      } else {
        toast.error(res.message || 'Não foi possível ativar a biometria.');
      }
    } catch {
      toast.error('Erro ao configurar biometria no dispositivo.');
    } finally {
      setIsActivating(false);
    }
  };

  const handleDismiss = () => {
    if (dontAskAgain) {
      setBiometricsPromptDismissed(true);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-purple-100 rounded-[28px] p-5 sm:p-6 max-w-sm w-full text-center space-y-4 shadow-2xl shadow-purple-950/20 relative">
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 p-1 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Biometric Icon Squircle */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#370a96] to-[#180348] border-2 border-purple-400/40 text-purple-200 flex items-center justify-center mx-auto shadow-lg shadow-purple-900/30">
          <Fingerprint className="w-9 h-9 text-[#c084fc] animate-pulse" />
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-900">
            Ativar Desbloqueio por Biometria?
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Use sua <strong>digital</strong> ou <strong>Face ID</strong> para entrar no Contas em Dia de forma rápida e segura, sem precisar digitar seu código de 6 dígitos toda vez.
          </p>
        </div>

        <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100 text-left text-xs text-purple-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 text-[#6332ec] shrink-0" />
            <span>100% Seguro e Nativo</span>
          </div>
          <p className="text-[11px] text-purple-800/90 leading-tight">
            Seus dados biométricos nunca saem do seu celular. O código de 6 dígitos continuará funcionando sempre.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleActivate}
            disabled={isActivating}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            <span>
              {isActivating ? 'Verificando dispositivo...' : 'Ativar Biometria no Celular'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            disabled={isActivating}
            className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            Agora Não
          </button>
        </div>

        <label className="flex items-center justify-center gap-2 text-[11px] text-slate-500 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(e) => setDontAskAgain(e.target.checked)}
            className="rounded text-[#6332ec] focus:ring-[#6332ec]"
          />
          <span>Não perguntar novamente</span>
        </label>
      </div>
    </div>
  );
};
