import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Lock, Delete, KeyRound, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { hasStoredPin, setStoredPin, verifyPin, setSessionUnlocked, resetPinSecurity } from '../lib/pinAuth';
import toast from 'react-hot-toast';

interface PinLockScreenProps {
  onUnlocked: () => void;
  onResetAllData?: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlocked, onResetAllData }) => {
  const isFirstTime = !hasStoredPin();

  // States
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [setupStep, setSetupStep] = useState<'create' | 'confirm'>('create');
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Keypad numbers 1-9, 0
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'backspace'];

  // Handle number input
  const handleNumber = useCallback(
    (num: string) => {
      setIsError(false);
      setErrorMessage('');

      if (isFirstTime) {
        if (setupStep === 'create') {
          if (pin.length < 6) {
            const next = pin + num;
            setPin(next);
            if (next.length === 6) {
              setTimeout(() => {
                setSetupStep('confirm');
              }, 250);
            }
          }
        } else {
          if (confirmPin.length < 6) {
            const next = confirmPin + num;
            setConfirmPin(next);
            if (next.length === 6) {
              // Validate match
              if (next === pin) {
                setStoredPin(pin)
                  .then(() => {
                    toast.success('Código de 6 dígitos cadastrado com sucesso!', { icon: '🔒' });
                    setSessionUnlocked(true);
                    onUnlocked();
                  })
                  .catch((err) => {
                    toast.error(err.message);
                  });
              } else {
                setIsError(true);
                setErrorMessage('Os códigos digitados não coincidem. Tente novamente.');
                setTimeout(() => {
                  setConfirmPin('');
                  setPin('');
                  setSetupStep('create');
                  setIsError(false);
                }, 1200);
              }
            }
          }
        }
      } else {
        // Unlock mode
        if (pin.length < 6) {
          const next = pin + num;
          setPin(next);
          if (next.length === 6) {
            // Verify PIN
            verifyPin(next).then((isValid) => {
              if (isValid) {
                setSessionUnlocked(true);
                toast.success('Acesso liberado!', { icon: '🔓', duration: 1500 });
                onUnlocked();
              } else {
                setIsError(true);
                setErrorMessage('Código incorreto. Tente novamente.');
                setTimeout(() => {
                  setPin('');
                  setIsError(false);
                }, 800);
              }
            });
          }
        }
      }
    },
    [isFirstTime, setupStep, pin, confirmPin, onUnlocked]
  );

  // Handle Backspace
  const handleBackspace = useCallback(() => {
    setIsError(false);
    setErrorMessage('');
    if (isFirstTime && setupStep === 'confirm') {
      setConfirmPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => prev.slice(0, -1));
    }
  }, [isFirstTime, setupStep]);

  // Handle Clear
  const handleClear = useCallback(() => {
    setIsError(false);
    setErrorMessage('');
    if (isFirstTime && setupStep === 'confirm') {
      setConfirmPin('');
    } else {
      setPin('');
    }
  }, [isFirstTime, setupStep]);

  // Physical keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleNumber(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNumber, handleBackspace, handleClear]);

  // Current active value to display in 6 slots
  const activeValue = isFirstTime && setupStep === 'confirm' ? confirmPin : pin;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-4 selection:bg-transparent">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-sm flex flex-col items-center text-center">
        {/* Shield / Lock Icon */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 p-0.5 shadow-xl shadow-indigo-600/20 mb-4 animate-in zoom-in-90 duration-300">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-indigo-400">
            {isFirstTime ? (
              <KeyRound className="w-8 h-8 text-emerald-400" />
            ) : (
              <Lock className="w-8 h-8 text-indigo-400" />
            )}
          </div>
        </div>

        {/* Title & Prompt */}
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mb-1">
          Contas em Dia
        </h1>

        <p className="text-xs sm:text-sm text-slate-400 mb-6 max-w-xs">
          {isFirstTime
            ? setupStep === 'create'
              ? 'Cadastre um código de 6 dígitos para proteger e entrar no app'
              : 'Confirme seu código de 6 dígitos'
            : 'Digite seu código de 6 dígitos para acessar'}
        </p>

        {/* 6 Digit Slots */}
        <div
          className={`flex items-center justify-center gap-2.5 sm:gap-3 mb-6 transition-transform ${
            isError ? 'animate-shake' : ''
          }`}
        >
          {[0, 1, 2, 3, 4, 5].map((index) => {
            const hasDigit = index < activeValue.length;
            const isCurrent = index === activeValue.length;
            return (
              <div
                key={index}
                className={`w-11 h-13 sm:w-12 sm:h-14 rounded-xl border-2 flex items-center justify-center transition-all ${
                  isError
                    ? 'border-rose-500 bg-rose-500/10'
                    : hasDigit
                    ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-sm shadow-indigo-500/20 scale-105'
                    : isCurrent
                    ? 'border-slate-500 bg-slate-900 animate-pulse'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                {hasDigit ? (
                  <span className="w-3.5 h-3.5 rounded-full bg-indigo-400 animate-in zoom-in-75 duration-150" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                )}
              </div>
            );
          })}
        </div>

        {/* Error / Instruction Message */}
        <div className="h-6 mb-4 flex items-center justify-center text-xs">
          {errorMessage ? (
            <span className="text-rose-400 font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errorMessage}
            </span>
          ) : isFirstTime && setupStep === 'confirm' ? (
            <span className="text-indigo-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Digite novamente para confirmar
            </span>
          ) : (
            <span className="text-slate-500">Use o teclado numérico ou os botões abaixo</span>
          )}
        </div>

        {/* Custom Touch Keypad */}
        <div className="w-full max-w-[280px] grid grid-cols-3 gap-3 mb-4">
          {keys.map((k, i) => {
            if (k === 'clear') {
              return (
                <button
                  key={i}
                  type="button"
                  onClick={handleClear}
                  disabled={activeValue.length === 0}
                  className="h-14 rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
                >
                  Limpar
                </button>
              );
            }

            if (k === 'backspace') {
              return (
                <button
                  key={i}
                  type="button"
                  onClick={handleBackspace}
                  disabled={activeValue.length === 0}
                  className="h-14 rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
                  title="Apagar último dígito"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }

            return (
              <button
                key={i}
                type="button"
                onClick={() => handleNumber(k)}
                className="h-14 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 text-white text-xl font-bold flex items-center justify-center transition-all active:scale-95 active:bg-indigo-600 shadow-sm"
              >
                {k}
              </button>
            );
          })}
        </div>

        {/* Footer actions for unlock screen */}
        {!isFirstTime && (
          <div className="mt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="text-xs text-slate-500 hover:text-indigo-400 transition-colors"
            >
              Esqueci meu código de 6 dígitos
            </button>
          </div>
        )}
      </div>

      {/* Forgot Code Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 max-w-sm w-full text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Código de Acesso</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              O código padrão definido para o aplicativo é <span className="font-mono font-bold text-indigo-400 text-sm">180325</span>.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetPinSecurity();
                  setShowForgotModal(false);
                  setPin('180325');
                  const isValid = await verifyPin('180325');
                  if (isValid) {
                    setSessionUnlocked(true);
                    toast.success('Código 180325 aplicado com sucesso!', { icon: '🔓' });
                    onUnlocked();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
              >
                Entrar com Código Padrão (180325)
              </button>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
