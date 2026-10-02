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
  ShieldCheck,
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
              ? 'Bem-vindo(a), Lucas Alencar!'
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
    <div className="fixed inset-0 z-50 bg-[#f6f7fb] flex flex-col items-center justify-center p-3 sm:p-4 selection:bg-purple-600 selection:text-white overflow-y-auto">
      {/* Background subtle fintech glows (matching the site) */}
      <div className="fixed top-12 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed -bottom-16 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#6332ec]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-sm sm:max-w-md flex flex-col items-center text-center my-auto py-4">
        {/* Main Card: Pure white, rounded-[32px], soft purple shadow (identical to the site) */}
        <div className="w-full bg-white rounded-[32px] p-6 sm:p-8 shadow-xl shadow-purple-600/10 border border-slate-100 relative overflow-hidden text-slate-800">
          {/* Subtle inside glow */}
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Brand Logo Image with Purple Ring */}
          <div className="relative mb-3 flex justify-center">
            <div className="relative animate-in zoom-in-90 duration-300">
              <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl overflow-hidden p-0.5 bg-gradient-to-tr from-[#6833e4] via-[#6332ec] to-[#7942f7] shadow-lg shadow-purple-600/25">
                <img
                  src="/app-logo.jpg"
                  alt="Contas em Dia Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-[14px]"
                />
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 p-1.5 bg-white border-2 border-purple-100 rounded-full shadow-md text-[#6332ec]">
                {viewMode === 'register' ? (
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#6332ec]" />
                )}
              </div>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Contas em Dia
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
            {viewMode === 'pin'
              ? 'Digite seu código de 6 dígitos para acessar'
              : 'Criar cadastro com código de 6 dígitos'}
          </p>

          {/* Status da Nuvem & Baixar App */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-3 mb-4 w-full">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700 shadow-2xs">
              <span className={`w-2 h-2 rounded-full ${isCloudConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isCloudConnected ? 'Nuvem Conectada' : 'Offline'}</span>
            </div>

            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3 py-1 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[#6332ec] text-[11px] font-bold flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer"
                title="Instalar ou Baixar o Aplicativo no Celular"
              >
                <Download className="w-3 h-3 text-[#6332ec]" />
                <span>Baixar App</span>
              </button>
            )}
          </div>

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
                      className={`w-10 h-13 sm:w-11 sm:h-14 rounded-2xl border-2 flex items-center justify-center transition-all ${
                        isPinError
                          ? 'border-rose-400 bg-rose-50 text-rose-600'
                          : hasDigit
                          ? 'border-[#6332ec] bg-purple-50 text-[#6332ec] shadow-sm shadow-purple-600/20 scale-105'
                          : isCurrent
                          ? 'border-purple-300 bg-purple-50/40 animate-pulse'
                          : 'border-slate-200 bg-slate-50/70 text-slate-300'
                      }`}
                    >
                      {hasDigit ? (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#6332ec] animate-in zoom-in-75 duration-150 shadow-xs" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-slate-300" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Error or Hint Message */}
              <div className="h-6 mb-3 flex items-center justify-center text-xs">
                {isVerifying ? (
                  <span className="text-[#6332ec] font-bold flex items-center gap-1.5 animate-pulse">
                    <KeyRound className="w-3.5 h-3.5" />
                    Verificando acesso...
                  </span>
                ) : pinErrorMessage ? (
                  <span className="text-rose-600 font-bold flex items-center gap-1 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {pinErrorMessage}
                  </span>
                ) : (
                  <span className="text-slate-400 font-semibold text-[11px]">
                    Toque nos números para entrar
                  </span>
                )}
              </div>

              {/* Touch Keypad (Matching Site Colors & Typography) */}
              <div className="w-full max-w-[270px] grid grid-cols-3 gap-2 sm:gap-2.5 mb-4">
                {keys.map((k, i) => {
                  if (k === 'clear') {
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={handleClear}
                        disabled={pin.length === 0 || isVerifying}
                        className="h-13 sm:h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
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
                        className="h-13 sm:h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                        title="Apagar dígito"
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
                      disabled={isVerifying}
                      className="h-13 sm:h-14 rounded-2xl bg-slate-50 hover:bg-purple-50 hover:border-[#6332ec] border border-slate-200/90 text-slate-800 text-xl sm:text-2xl font-black flex items-center justify-center transition-all active:scale-92 active:bg-[#6332ec] active:text-white shadow-2xs cursor-pointer select-none"
                    >
                      {k}
                    </button>
                  );
                })}
              </div>

              {/* Actions: Registration & Install Button */}
              <div className="w-full pt-3 border-t border-slate-100 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('register');
                    setRegSuccessData(null);
                  }}
                  className="w-full py-2.5 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[#6332ec] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Não tem acesso? Solicitar Cadastro</span>
                </button>

                {!isInstalled && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-purple-600" />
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
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3.5 animate-in zoom-in-95 duration-200 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900">Cadastro Enviado!</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Olá, <strong className="text-slate-900">{regSuccessData.name}</strong>! Seu pedido de
                      acesso foi enviado para o administrador.
                    </p>
                    <p className="text-[11px] text-emerald-800 mt-1 font-semibold">
                      Assim que for aprovado, você entrará digitando diretamente o seu código de 6 dígitos!
                    </p>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-emerald-200 text-left text-xs space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>WhatsApp:</span>
                      <strong className="text-emerald-700">
                        {formatPhoneDisplay(regSuccessData.whatsapp)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Status:</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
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
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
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
                    className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Voltar para o Teclado de 6 Dígitos</span>
                  </button>
                </div>
              ) : (
                /* Registration Form */
                <form onSubmit={handleRegisterSubmit} className="w-full space-y-3 text-left">
                  <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200/80 text-[11px] text-purple-900 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#6332ec] shrink-0 mt-0.5" />
                    <span>
                      Cadastre seu nome, WhatsApp e escolha seu código de 6 dígitos. Após a aprovação do
                      administrador, você entrará digitando esses 6 números.
                    </span>
                  </div>

                  {/* 1. Nome Completo */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Seu Nome Completo *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Digite seu nome completo"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* 2. WhatsApp com DDD */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      WhatsApp (com DDD)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="tel"
                        value={regWhatsapp ? formatPhoneDisplay(regWhatsapp) : ''}
                        onChange={(e) => handleWhatsappChange(e.target.value)}
                        placeholder="(11) 98765-4321"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* 3. Código de 6 Dígitos */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Criar Código de 6 Dígitos (Somente números)
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={regPin}
                        onChange={(e) => handleRegPinChange(e.target.value)}
                        placeholder="•••••• (6 números)"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 font-mono tracking-widest placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Este será o seu código para entrar no aplicativo
                    </span>
                  </div>

                  {/* 4. Confirmar Código de 6 Dígitos */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Confirmar Código de 6 Dígitos
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={regConfirmPin}
                        onChange={(e) => handleRegConfirmPinChange(e.target.value)}
                        placeholder="•••••• (repita os 6 números)"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 font-mono tracking-widest placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* Submit Registration Button */}
                  <button
                    type="submit"
                    disabled={isRegistering}
                    className="w-full py-2.5 rounded-2xl bg-[#6332ec] hover:bg-purple-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/25 transition-all disabled:opacity-50 mt-2 cursor-pointer"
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
                      className="text-xs text-slate-500 hover:text-[#6332ec] transition-colors inline-flex items-center gap-1 cursor-pointer font-semibold"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Já tenho código, voltar para o teclado</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Status Pending for Unapproved User */}
      {pendingAccountInfo && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-100 rounded-[28px] p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className="w-13 h-13 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-xs">
              <Clock className="w-7 h-7 animate-pulse" />
            </div>

            <div>
              <h3 className="text-base font-black text-slate-900">Cadastro Aguardando Aprovação</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                Olá, <strong className="text-slate-900">{pendingAccountInfo.name}</strong>! Seu código de 6
                dígitos já está cadastrado, porém ainda está aguardando a aprovação do administrador no
                aplicativo.
              </p>
            </div>

            {pendingAccountInfo.whatsapp && (
              <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200 text-xs text-slate-600">
                WhatsApp:{' '}
                <span className="text-[#6332ec] font-bold">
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
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Avisar Administrador no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setPendingAccountInfo(null)}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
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
    </div>
  );
};
