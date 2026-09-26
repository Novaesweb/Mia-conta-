import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  Delete,
  AlertCircle,
  CheckCircle2,
  User,
  Phone,
  KeyRound,
  UserPlus,
  Clock,
  MessageCircle,
  Sparkles,
  ArrowLeft,
  Download,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import { setSessionUnlocked } from '../lib/pinAuth';
import {
  submitAccountRequest,
  verify6DigitPinAccess,
  fetchAllAccountRequests,
  subscribeToAccountRequests,
  formatPhoneDisplay,
  cleanPhoneNumber,
  getWhatsAppDirectLink,
  saveSession,
} from '../lib/accountRequests';
import { usePWAInstall } from '../lib/usePWAInstall';
import { PWAInstallModal } from './PWAInstallModal';
import { SyncUpdateModal } from './SyncUpdateModal';
import toast from 'react-hot-toast';

interface PinLockScreenProps {
  onUnlocked: (isAdmin?: boolean, user?: { id: string; name: string; whatsapp: string }) => void;
  onResetAllData?: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlocked }) => {
  // Main view modes: 'pin' (6-digit keypad) | 'register' (new user signup form)
  const [viewMode, setViewMode] = useState<'pin' | 'register'>('pin');

  // PWA Install State & Modal
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isCloudConnected, setIsCloudConnected] = useState(true);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Auto-subscribe to Firestore on Login Screen to always have 100% same data as the website
  useEffect(() => {
    fetchAllAccountRequests().catch(() => setIsCloudConnected(false));
    const unsubscribe = subscribeToAccountRequests(() => {
      setIsCloudConnected(true);
    });
    return () => unsubscribe();
  }, []);

  // Handle Syncing directly from Lock Screen
  const handlePerformSyncLockScreen = async () => {
    try {
      await fetchAllAccountRequests();
      setIsCloudConnected(true);
      return {
        success: true,
        message: 'Permissões e dados sincronizados com o Firebase!',
      };
    } catch {
      setIsCloudConnected(false);
      return {
        success: false,
        message: 'Falha ao conectar ao servidor. Verifique sua rede.',
      };
    }
  };

  // 6-digit PIN state (Keypad)
  const [pin, setPin] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPinError, setIsPinError] = useState(false);
  const [pinErrorMessage, setPinErrorMessage] = useState<string>('');

  // Registration Form (Nome, WhatsApp, Código de 6 dígitos)
  const [regName, setRegName] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regConfirmPin, setRegConfirmPin] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Success state after submitting registration
  const [regSuccessData, setRegSuccessData] = useState<{
    name: string;
    whatsapp: string;
    message: string;
  } | null>(null);

  // Pending approval status modal for unregistered or pending PIN
  const [pendingAccountInfo, setPendingAccountInfo] = useState<{
    name: string;
    whatsapp: string;
  } | null>(null);

  // Format WhatsApp input as user types
  const handleWhatsappChange = (val: string) => {
    const raw = cleanPhoneNumber(val).slice(0, 11);
    setRegWhatsapp(raw);
  };

  // Format 6-digit PIN registration fields
  const handleRegPinChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 6);
    setRegPin(digitsOnly);
  };

  const handleRegConfirmPinChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 6);
    setRegConfirmPin(digitsOnly);
  };

  // Quick Install Handler from Login Screen
  const handleInstallClick = async () => {
    if (isInstallable) {
      const res = await install();
      if (res === 'accepted') {
        toast.success('Aplicativo instalado no celular com sucesso!', { icon: '📱' });
        return;
      }
    }
    setIsInstallModalOpen(true);
  };

  // Verify entered 6-digit PIN
  const handleVerifyEnteredPin = useCallback(
    async (code: string) => {
      setIsVerifying(true);
      try {
        const result = await verify6DigitPinAccess(code);

        if (result.success) {
          setSessionUnlocked(true);
          saveSession({
            isUnlocked: true,
            isAdmin: result.isAdmin,
            user: result.user,
          });

          toast.success(
            result.isAdmin
              ? 'Acesso liberado como Administrador!'
              : `Bem-vindo(a), ${result.user?.name || ''}!`,
            { icon: '🔓', duration: 2000 }
          );

          onUnlocked(result.isAdmin, result.user);
          return;
        }

        // Handle unsuccessful attempts
        setIsPinError(true);
        if (result.reason === 'pending') {
          setPinErrorMessage('Cadastro aguardando aprovação');
          setPendingAccountInfo({
            name: result.user?.name || 'Usuário',
            whatsapp: result.user?.whatsapp || '',
          });
        } else if (result.reason === 'rejected') {
          setPinErrorMessage('Cadastro não aprovado pelo administrador');
          toast.error('Este cadastro foi recusado ou suspenso pelo administrador.', {
            duration: 5000,
          });
        } else {
          setPinErrorMessage('Código incorreto ou não cadastrado');
        }

        setTimeout(() => {
          setPin('');
          setIsPinError(false);
        }, 1200);
      } catch {
        setIsPinError(true);
        setPinErrorMessage('Erro de conexão ao verificar');
        setTimeout(() => {
          setPin('');
          setIsPinError(false);
        }, 1000);
      } finally {
        setIsVerifying(false);
      }
    },
    [onUnlocked]
  );

  // Handle PIN Number Input
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'backspace'];

  const handleNumber = useCallback(
    (num: string) => {
      if (isVerifying) return;
      setIsPinError(false);
      setPinErrorMessage('');

      if (pin.length < 6) {
        const next = pin + num;
        setPin(next);
        if (next.length === 6) {
          handleVerifyEnteredPin(next);
        }
      }
    },
    [pin, isVerifying, handleVerifyEnteredPin]
  );

  const handleBackspace = useCallback(() => {
    if (isVerifying) return;
    setIsPinError(false);
    setPinErrorMessage('');
    setPin((prev) => prev.slice(0, -1));
  }, [isVerifying]);

  const handleClear = useCallback(() => {
    if (isVerifying) return;
    setIsPinError(false);
    setPinErrorMessage('');
    setPin('');
  }, [isVerifying]);

  // Keyboard support when PIN keypad is active
  useEffect(() => {
    if (viewMode !== 'pin') return;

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
  }, [viewMode, handleNumber, handleBackspace, handleClear]);

  // Handle Account Registration (Nome, WhatsApp, 6 dígitos)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!regName.trim() || regName.trim().length < 2) {
      toast.error('Por favor, digite seu nome completo.');
      return;
    }

    const cleanPhone = cleanPhoneNumber(regWhatsapp);
    if (cleanPhone.length < 10) {
      toast.error('Digite um WhatsApp válido com DDD (ex: 11987654321).');
      return;
    }

    if (regPin.length !== 6 || !/^\d{6}$/.test(regPin)) {
      toast.error('O código de acesso deve ter exatamente 6 números.');
      return;
    }

    if (regPin !== regConfirmPin) {
      toast.error('Os códigos de 6 dígitos digitados não são iguais.');
      return;
    }

    setIsRegistering(true);
    try {
      const res = await submitAccountRequest(regName, cleanPhone, regPin);

      if (res.success) {
        setRegSuccessData({
          name: regName.trim(),
          whatsapp: cleanPhone,
          message: res.message,
        });
        toast.success('Cadastro enviado para aprovação do administrador!', {
          icon: '🚀',
          duration: 4500,
        });
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error('Falha ao registrar solicitação. Verifique sua conexão.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-start sm:justify-center p-3 sm:p-4 selection:bg-transparent overflow-y-auto">
      {/* Background glow effects */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar with Cloud status, Sync & PWA Download buttons on Login Screen (Safe Area & Notch Aware) */}
      <div className="w-full max-w-sm flex items-center justify-between gap-2 px-2 pt-6 sm:pt-8 pb-3 mb-2 z-10">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/95 border border-slate-800 text-[11px] font-medium text-slate-300 shadow-sm">
          <span className={`w-2 h-2 rounded-full ${isCloudConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>{isCloudConnected ? 'Nuvem Conectada' : 'Offline'}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
            title="Buscar e baixar atualizações do servidor"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
            <span>Atualizar</span>
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
              title="Instalar ou Baixar o Aplicativo no Celular"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Baixar App</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full max-w-sm flex flex-col items-center text-center my-auto py-2">
        {/* Brand Icon */}
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 p-0.5 shadow-xl shadow-indigo-600/20 mb-2 animate-in zoom-in-90 duration-300">
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
            {viewMode === 'register' ? (
              <UserPlus className="w-7 h-7 text-emerald-400" />
            ) : (
              <Lock className="w-7 h-7 text-indigo-400" />
            )}
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mb-0.5">
          Contas em Dia
        </h1>
        <p className="text-xs text-slate-400 mb-3.5">
          {viewMode === 'pin'
            ? 'Digite seu código de 6 dígitos para acessar'
            : 'Criar cadastro com código de 6 dígitos'}
        </p>

        {/* ============================================================== */}
        {/* VIEW 1: TECLADO DE 6 DÍGITOS EXCLUSIVO (Acesso Principal)      */}
        {/* ============================================================== */}
        {viewMode === 'pin' && (
          <div className="w-full flex flex-col items-center animate-in fade-in duration-200">
            {/* 6 Digit Slots */}
            <div
              className={`flex items-center justify-center gap-2 sm:gap-2.5 mb-2.5 transition-transform ${
                isPinError ? 'animate-shake' : ''
              }`}
            >
              {[0, 1, 2, 3, 4, 5].map((index) => {
                const hasDigit = index < pin.length;
                const isCurrent = index === pin.length;
                return (
                  <div
                    key={index}
                    className={`w-10 h-12 sm:w-11 sm:h-13 rounded-xl border-2 flex items-center justify-center transition-all ${
                      isPinError
                        ? 'border-rose-500 bg-rose-500/10'
                        : hasDigit
                        ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-sm shadow-indigo-500/20 scale-105'
                        : isCurrent
                        ? 'border-slate-500 bg-slate-900 animate-pulse'
                        : 'border-slate-800 bg-slate-900/60'
                    }`}
                  >
                    {hasDigit ? (
                      <span className="w-3 h-3 rounded-full bg-indigo-400 animate-in zoom-in-75 duration-150" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Error or Hint Message */}
            <div className="h-5 mb-2.5 flex items-center justify-center text-xs">
              {isVerifying ? (
                <span className="text-indigo-400 font-semibold flex items-center gap-1.5 animate-pulse">
                  <KeyRound className="w-3.5 h-3.5" />
                  Verificando acesso...
                </span>
              ) : pinErrorMessage ? (
                <span className="text-rose-400 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {pinErrorMessage}
                </span>
              ) : (
                <span className="text-slate-500 text-[11px]">Toque nos números para entrar</span>
              )}
            </div>

            {/* Touch Keypad */}
            <div className="w-full max-w-[260px] grid grid-cols-3 gap-2 mb-3.5">
              {keys.map((k, i) => {
                if (k === 'clear') {
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={handleClear}
                      disabled={pin.length === 0 || isVerifying}
                      className="h-12 rounded-xl bg-slate-900/70 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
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
                      disabled={pin.length === 0 || isVerifying}
                      className="h-12 rounded-xl bg-slate-900/70 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                  );
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleNumber(k)}
                    disabled={isVerifying}
                    className="h-12 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800 text-white text-lg font-bold flex items-center justify-center transition-all active:scale-95 active:bg-indigo-600 shadow-sm"
                  >
                    {k}
                  </button>
                );
              })}
            </div>

            {/* Actions: Registration & Install Button */}
            <div className="w-full pt-2.5 border-t border-slate-900 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewMode('register');
                  setRegSuccessData(null);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 text-emerald-400 hover:text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Não tem acesso? Solicitar Cadastro</span>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="w-full py-2 rounded-xl bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-500/30 text-indigo-300 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Baixar / Instalar Aplicativo no Celular</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: CADASTRO COM CÓDIGO DE 6 DÍGITOS                       */}
        {/* ============================================================== */}
        {viewMode === 'register' && (
          <div className="w-full animate-in fade-in duration-200">
            {regSuccessData ? (
              /* Success confirmation after registration */
              <div className="p-4 bg-slate-900/90 border border-emerald-500/30 rounded-2xl space-y-3.5 animate-in zoom-in-95 duration-200 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">Cadastro Enviado!</h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Olá, <strong className="text-white">{regSuccessData.name}</strong>! Seu pedido de
                    acesso foi enviado para o administrador.
                  </p>
                  <p className="text-[11px] text-emerald-300/90 mt-1 font-medium">
                    Assim que for aprovado, você entrará digitando diretamente o seu código de 6 dígitos!
                  </p>
                </div>

                <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-left text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>WhatsApp:</span>
                    <strong className="text-emerald-400">
                      {formatPhoneDisplay(regSuccessData.whatsapp)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Status:</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 inline-flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      Aguardando Aprovação
                    </span>
                  </div>
                </div>

                {/* WhatsApp Direct Notification Link to Admin */}
                <a
                  href={getWhatsAppDirectLink(
                    regSuccessData.whatsapp,
                    `Olá! Acabei de criar meu cadastro no app Contas em Dia (Nome: ${regSuccessData.name}, WhatsApp: ${formatPhoneDisplay(
                      regSuccessData.whatsapp
                    )}) e aguardo a aprovação do meu código de 6 dígitos!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Avisar Administrador no WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setRegSuccessData(null);
                    setViewMode('pin');
                    setPin('');
                  }}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para o Teclado de 6 Dígitos</span>
                </button>
              </div>
            ) : (
              /* Registration Form */
              <form onSubmit={handleRegisterSubmit} className="w-full space-y-3 text-left">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>
                    Cadastre seu nome, WhatsApp e escolha seu código de 6 dígitos. Após a aprovação do
                    administrador, você entrará digitando esses 6 números.
                  </span>
                </div>

                {/* 1. Nome Completo */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Nome Completo
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ex: Carlos Silva"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>

                {/* 2. WhatsApp com DDD */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    WhatsApp (com DDD)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="tel"
                      value={regWhatsapp ? formatPhoneDisplay(regWhatsapp) : ''}
                      onChange={(e) => handleWhatsappChange(e.target.value)}
                      placeholder="(11) 98765-4321"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>

                {/* 3. Código de 6 Dígitos */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Criar Código de 6 Dígitos (Somente números)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={regPin}
                      onChange={(e) => handleRegPinChange(e.target.value)}
                      placeholder="•••••• (6 números)"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-white font-mono tracking-widest placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Este será o seu código para entrar no aplicativo
                  </span>
                </div>

                {/* 4. Confirmar Código de 6 Dígitos */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Confirmar Código de 6 Dígitos
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={regConfirmPin}
                      onChange={(e) => handleRegConfirmPinChange(e.target.value)}
                      placeholder="•••••• (repita os 6 números)"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-white font-mono tracking-widest placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Submit Registration Button */}
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 mt-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {isRegistering ? 'Enviando cadastro...' : 'Enviar Cadastro para Aprovação'}
                  </span>
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('pin')}
                    className="text-xs text-slate-400 hover:text-white transition-colors inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 3" />
                    <span>Já tenho código, voltar para o teclado</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Modal: Status Pending for Unapproved User */}
      {pendingAccountInfo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 max-w-sm w-full text-center space-y-3.5 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>

            <div>
              <h3 className="text-base font-bold text-white">Cadastro Aguardando Aprovação</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Olá, <strong className="text-white">{pendingAccountInfo.name}</strong>! Seu código de 6
                dígitos já está cadastrado, porém ainda está aguardando a aprovação do administrador no
                aplicativo.
              </p>
            </div>

            {pendingAccountInfo.whatsapp && (
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs text-slate-400">
                WhatsApp:{' '}
                <span className="text-emerald-400 font-bold">
                  {formatPhoneDisplay(pendingAccountInfo.whatsapp)}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={getWhatsAppDirectLink(
                  pendingAccountInfo.whatsapp,
                  `Olá! Meu nome é ${pendingAccountInfo.name} e meu código de 6 dígitos no Contas em Dia está aguardando aprovação. Você pode liberar meu acesso?`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Avisar Administrador no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setPendingAccountInfo(null)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Entendido, vou aguardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PWA Install Modal */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Sync Update Modal */}
      <SyncUpdateModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onPerformSync={handlePerformSyncLockScreen}
      />
    </div>
  );
};
