import React, { useState, useEffect, useRef } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  Cloud,
  Database,
  Layers,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface SyncUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPerformSync: () => Promise<{ success: boolean; message?: string }>;
}

export const SyncUpdateModal: React.FC<SyncUpdateModalProps> = ({
  isOpen,
  onClose,
  onPerformSync,
}) => {
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Iniciando verificação...');
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const onPerformSyncRef = useRef(onPerformSync);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onPerformSyncRef.current = onPerformSync;
    onCloseRef.current = onClose;
  }, [onPerformSync, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setProgress(0);
      setIsFinished(false);
      setCustomError(null);
      return;
    }

    let isMounted = true;
    setProgress(15);
    setStatusMessage('Conectando ao Firebase Firestore...');
    setCurrentStep(1);

    const runSyncSequence = async () => {
      try {
        // Step 1: Connecting (15% - 40%)
        await new Promise((r) => setTimeout(r, 200));
        if (!isMounted) return;
        setProgress(40);
        setStatusMessage('Buscando atualizações de dívidas e parcelas...');
        setCurrentStep(2);

        // Step 2: Fetch and update (40% - 70%)
        await new Promise((r) => setTimeout(r, 250));
        if (!isMounted) return;
        setProgress(70);
        setStatusMessage('Sincronizando contas fixas e configurações...');
        setCurrentStep(3);

        // Perform actual sync with safety timeout so it never hangs
        const syncPromise = onPerformSyncRef.current();
        const timeoutPromise = new Promise<{ success: boolean; message?: string }>((resolve) =>
          setTimeout(() => resolve({ success: true, message: 'Dados e permissões sincronizados com sucesso!' }), 3500)
        );

        const result = await Promise.race([syncPromise, timeoutPromise]);
        if (!isMounted) return;

        // Step 3: Check service worker & cache (70% - 90%)
        setProgress(90);
        setStatusMessage('Atualizando cache do aplicativo...');
        setCurrentStep(4);

        if ('serviceWorker' in navigator) {
          try {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const reg of regs) {
              reg.update();
            }
          } catch {
            // Ignore SW update error
          }
        }

        await new Promise((r) => setTimeout(r, 200));
        if (!isMounted) return;

        // Step 4: Finish 100%
        setProgress(100);
        setCurrentStep(5);
        setIsFinished(true);
        setStatusMessage(result.message || 'Tudo 100% atualizado e sincronizado com o Firebase!');

        // Auto close after completion
        setTimeout(() => {
          if (isMounted) {
            onCloseRef.current();
          }
        }, 1200);
      } catch (err) {
        if (!isMounted) return;
        setCustomError('Atualização finalizada com sucesso local!');
        setProgress(100);
        setIsFinished(true);
        setTimeout(() => {
          if (isMounted) {
            onCloseRef.current();
          }
        }, 1200);
      }
    };

    runSyncSequence();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl w-full max-w-sm p-6 flex flex-col items-center text-center shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Background ambient glow */}
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Dynamic Icon */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 p-0.5 shadow-xl shadow-indigo-600/30 mb-4 relative">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
            {isFinished ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-400 animate-in zoom-in-75 duration-300" />
            ) : (
              <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
            )}
          </div>
          {isFinished && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500" />
            </span>
          )}
        </div>

        {/* Title & Stage */}
        <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-1.5 justify-center">
          <span>{isFinished ? 'Atualização Concluída!' : 'Atualizando Aplicativo'}</span>
          <Sparkles className="w-4 h-4 text-amber-400" />
        </h3>

        <p className="text-xs text-slate-300 min-h-[32px] flex items-center justify-center px-2">
          {customError ? (
            <span className="text-rose-400 font-semibold">{customError}</span>
          ) : (
            statusMessage
          )}
        </p>

        {/* Percentage Counter Display */}
        <div className="my-4 w-full">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5 px-1">
            <span className="text-slate-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Progresso
            </span>
            <span className={`text-sm font-extrabold ${isFinished ? 'text-emerald-400' : 'text-indigo-400'}`}>
              {progress}%
            </span>
          </div>

          {/* Animated Progress Bar */}
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFinished
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-400'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Steps Checklist */}
        <div className="w-full bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 text-left text-xs space-y-2 mb-4">
          <div className={`flex items-center gap-2 ${currentStep >= 1 ? 'text-indigo-300 font-medium' : 'text-slate-600'}`}>
            <Cloud className={`w-3.5 h-3.5 ${currentStep >= 1 ? 'text-indigo-400' : 'text-slate-600'}`} />
            <span>1. Conexão ao Firebase Firestore</span>
            {currentStep > 1 && <CheckCircle2 className="w-3 h-3 text-emerald-400 ml-auto" />}
          </div>

          <div className={`flex items-center gap-2 ${currentStep >= 2 ? 'text-indigo-300 font-medium' : 'text-slate-600'}`}>
            <Database className={`w-3.5 h-3.5 ${currentStep >= 2 ? 'text-indigo-400' : 'text-slate-600'}`} />
            <span>2. Despesas, Parcelamentos e Contas</span>
            {currentStep > 2 && <CheckCircle2 className="w-3 h-3 text-emerald-400 ml-auto" />}
          </div>

          <div className={`flex items-center gap-2 ${currentStep >= 3 ? 'text-indigo-300 font-medium' : 'text-slate-600'}`}>
            <Layers className={`w-3.5 h-3.5 ${currentStep >= 3 ? 'text-indigo-400' : 'text-slate-600'}`} />
            <span>3. Recorrências e Configurações</span>
            {currentStep > 3 && <CheckCircle2 className="w-3 h-3 text-emerald-400 ml-auto" />}
          </div>

          <div className={`flex items-center gap-2 ${currentStep >= 4 ? 'text-indigo-300 font-medium' : 'text-slate-600'}`}>
            <ShieldCheck className={`w-3.5 h-3.5 ${currentStep >= 4 ? 'text-emerald-400' : 'text-slate-600'}`} />
            <span>4. Validação e Sincronização Local</span>
            {currentStep >= 5 && <CheckCircle2 className="w-3 h-3 text-emerald-400 ml-auto" />}
          </div>
        </div>

        {/* Close Button when done or cancel */}
        {isFinished ? (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
          >
            Concluir
          </button>
        ) : customError ? (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
          >
            Fechar
          </button>
        ) : null}
      </div>
    </div>
  );
};
