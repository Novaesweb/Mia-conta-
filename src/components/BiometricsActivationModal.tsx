import React, { useState } from 'react';
import { Fingerprint, ShieldCheck, X, KeyRound, CheckCircle2, Lock } from 'lucide-react';
import { registerBiometrics, setBiometricsPromptDismissed } from '../lib/biometrics';
import { verify6DigitPinAccess, saveSession } from '../lib/accountRequests';
import { setSessionUnlocked } from '../lib/pinAuth';
import toast from 'react-hot-toast';

interface BiometricsActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  pin?: string;
  user?: {
    id: string;
    name: string;
    whatsapp?: string;
    isAdmin: boolean;
  };
  onSuccess?: (isAdmin: boolean, user?: { id: string; name: string; whatsapp: string }) => void;
}

export const BiometricsActivationModal: React.FC<BiometricsActivationModalProps> = ({
  isOpen,
  onClose,
  pin: initialPin,
  user: initialUser,
  onSuccess,
}) => {
  const [pin, setPin] = useState(initialPin || '');
  const [isActivating, setIsActivating] = useState(false);
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleActivateWithPin = async (codeToUse: string) => {
    if (!codeToUse || codeToUse.length !== 6) {
      setErrorMessage('Digite seu código de 6 dígitos para vincular a biometria.');
      return;
    }

    setIsActivating(true);
    setErrorMessage('');

    try {
      // 1. Verify PIN if user info wasn't pre-passed
      let targetUser = initialUser;
      let targetIsAdmin = initialUser?.isAdmin ?? false;

      if (!targetUser) {
        const verifyResult = await verify6DigitPinAccess(codeToUse);
        if (!verifyResult.success) {
          if (verifyResult.reason === 'pending') {
            setErrorMessage('Este cadastro está aguardando aprovação do administrador.');
          } else if (verifyResult.reason === 'rejected') {
            setErrorMessage('Este cadastro não foi aprovado pelo administrador.');
          } else {
            setErrorMessage('Código de 6 dígitos incorreto.');
          }
          setIsActivating(false);
          return;
        }

        targetIsAdmin = verifyResult.isAdmin;
        targetUser = {
          id: verifyResult.user?.id || (verifyResult.isAdmin ? 'admin' : 'user'),
          name: verifyResult.user?.name || (verifyResult.isAdmin ? 'Lucas Alencar' : 'Usuário'),
          whatsapp: verifyResult.user?.whatsapp,
          isAdmin: verifyResult.isAdmin,
        };
      }

      // 2. Register biometrics on the device
      const res = await registerBiometrics(codeToUse, targetUser);
      if (res.success) {
        setSessionUnlocked(true);
        saveSession({
          isUnlocked: true,
          isAdmin: targetIsAdmin,
          user: targetUser,
        });

        toast.success('Desbloqueio por biometria ativado com sucesso!', {
          icon: '🔐',
          duration: 3500,
        });

        onSuccess?.(targetIsAdmin, targetUser);
        onClose();
      } else {
        setErrorMessage(res.message || 'Não foi possível ativar a biometria.');
      }
    } catch {
      setErrorMessage('Erro ao configurar biometria no dispositivo.');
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
            {initialPin ? 'Ativar Desbloqueio por Biometria?' : 'Configurar Entrada por Digital / Face ID'}
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            {initialPin
              ? 'Use sua digital ou Face ID para entrar rapidamente nas próximas vezes sem precisar digitar o código de 6 dígitos toda vez.'
              : 'Para vincular sua biometria com segurança, digite seu código de 6 dígitos uma única vez:'}
          </p>
        </div>

        {/* PIN Input field if not pre-passed */}
        {!initialPin && (
          <div className="space-y-1.5 text-left">
            <label className="block text-[11px] font-bold text-slate-700">
              Seu Código de 6 Dígitos
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-purple-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setErrorMessage('');
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                }}
                placeholder="•••••• (6 números)"
                className="w-full bg-purple-50/50 border border-purple-200 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 font-mono tracking-widest focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
              />
            </div>
          </div>
        )}

        {/* Error Message */}
        {errorMessage && (
          <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {errorMessage}
          </div>
        )}

        {/* Security badge */}
        <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100 text-left text-xs text-purple-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4 text-[#6332ec] shrink-0" />
            <span>100% Seguro e Nativo</span>
          </div>
          <p className="text-[11px] text-purple-800/90 leading-tight">
            Seus dados biométricos ficam apenas no seu celular. O código de 6 dígitos continuará funcionando sempre.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleActivateWithPin(pin)}
            disabled={isActivating || (!initialPin && pin.length !== 6)}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/25 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            <span>
              {isActivating
                ? 'Verificando dispositivo...'
                : initialPin
                ? 'Ativar Biometria no Celular'
                : 'Vincular Biometria & Entrar'}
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

        {initialPin && (
          <label className="flex items-center justify-center gap-2 text-[11px] text-slate-500 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={dontAskAgain}
              onChange={(e) => setDontAskAgain(e.target.checked)}
              className="rounded text-[#6332ec] focus:ring-[#6332ec]"
            />
            <span>Não perguntar novamente</span>
          </label>
        )}
      </div>
    </div>
  );
};
