import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Smartphone,
  Fingerprint,
  Terminal,
  X,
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
  ADMIN_TI_WHATSAPP,
} from '../lib/accountRequests';
import {
  isBiometricsSupported,
  isBiometricsEnabled,
  authenticateWithBiometrics,
  isBiometricsPromptDismissed,
} from '../lib/biometrics';
import { logAppError, ERROR_CODES } from '../lib/errorLogger';
import { BiometricsActivationModal } from './BiometricsActivationModal';
import { ErrorLogModal } from './ErrorLogModal';
import { usePWAInstall } from '../lib/usePWAInstall';
import { PWAInstallModal } from './PWAInstallModal';
import appLogoImg from '../assets/app-logo.png';
import toast from 'react-hot-toast';

interface PinLockScreenProps {
  onUnlocked: (isAdmin?: boolean, user?: { id: string; name: string; whatsapp: string }) => void;
  onResetAllData?: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlocked }) => {
  // Main view modes: 'pin' (6-digit keypad) | 'register' (new user signup form)
  const [viewMode, setViewMode] = useState<'pin' | 'register'>('pin');

  // Biometrics State
  const [isBioSupported, setIsBioSupported] = useState(false);
  const [isBioEnabled, setIsBioEnabled] = useState(false);
  const [biometricsPromptData, setBiometricsPromptData] = useState<{
    pin: string;
    user: { id: string; name: string; whatsapp?: string; isAdmin: boolean };
    pendingUnlock: () => void;
  } | null>(null);

  // PWA Install State & Modal
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isErrorLogOpen, setIsErrorLogOpen] = useState(false);
  const { isInstallable, install } = usePWAInstall();

  // Auto-subscribe to Firestore on Login Screen
  useEffect(() => {
    fetchAllAccountRequests().catch(() => {});
    const unsubscribe = subscribeToAccountRequests(() => {});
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

  // Forgot Password / Recovery State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotName, setForgotName] = useState('');
  const [forgotPhone, setForgotPhone] = useState('');

  // Success state after submitting registration
  const [regSuccessData, setRegSuccessData] = useState<{
    id: string;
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
    async (code: string, isFromBiometrics = false) => {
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

          // Check if we should offer native biometrics activation after successful 6-digit PIN login
          const shouldOfferBiometrics =
            !isFromBiometrics &&
            isBioSupported &&
            !isBiometricsEnabled() &&
            !isBiometricsPromptDismissed();

          if (shouldOfferBiometrics) {
            setBiometricsPromptData({
              pin: code,
              user: {
                id: result.user?.id || 'admin',
                name: result.user?.name || (result.isAdmin ? 'Lucas Alencar' : 'Usuário'),
                whatsapp: result.user?.whatsapp,
                isAdmin: result.isAdmin,
              },
              pendingUnlock: () => onUnlocked(result.isAdmin, result.user),
            });
            return;
          }

          onUnlocked(result.isAdmin, result.user);
          return;
        }

        // Handle unsuccessful attempts
        setIsPinError(true);
        if (result.reason === 'pending') {
          logAppError(
            ERROR_CODES.AUTH_PENDING_APPROVAL,
            'Cadastro aguardando aprovação do administrador',
            { user: result.user }
          );
          setPinErrorMessage('[ERR-AUTH-002] Cadastro aguardando aprovação. Chame a TI.');
          setPendingAccountInfo({
            name: result.user?.name || 'Usuário',
            whatsapp: result.user?.whatsapp || '',
          });
        } else if (result.reason === 'rejected') {
          logAppError(
            ERROR_CODES.AUTH_REJECTED,
            'Cadastro recusado pelo administrador',
            { user: result.user }
          );
          setPinErrorMessage('[ERR-AUTH-003] Cadastro recusado. Chame a TI.');
          toast.error(
            '[ERR-AUTH-003] Este cadastro foi recusado ou suspenso pelo administrador. Chame a equipe de TI.',
            { duration: 6000 }
          );
        } else {
          logAppError(
            ERROR_CODES.AUTH_INVALID_PIN,
            'Tentativa de acesso com código de 6 dígitos não reconhecido',
            { digitsEntered: '******' }
          );
          setPinErrorMessage('[ERR-AUTH-001] Código incorreto. Chame a TI se esqueceu.');
        }

        setTimeout(() => {
          setPin('');
          setIsPinError(false);
        }, 1200);
      } catch (err: unknown) {
        logAppError(ERROR_CODES.NET_OFFLINE, 'Falha de conexão ao verificar PIN', err);
        setIsPinError(true);
        setPinErrorMessage('[ERR-NET-001] Erro de conexão. Chame a TI.');
        setTimeout(() => {
          setPin('');
          setIsPinError(false);
        }, 1000);
      } finally {
        setIsVerifying(false);
      }
    },
    [onUnlocked, isBioSupported]
  );

  // Native Biometrics Unlock Trigger (Touch ID / Face ID / Android Biometrics)
  const handleBiometricLogin = useCallback(async () => {
    if (isVerifying) return;
    setIsVerifying(true);
    setIsPinError(false);
    setPinErrorMessage('');

    try {
      const bioEnabled = isBiometricsEnabled();
      if (!bioEnabled) {
        setIsVerifying(false);
        // Open the activation modal directly so user can type their 6 digits and activate!
        setBiometricsPromptData({
          pin: pin.length === 6 ? pin : '',
          user: undefined as any,
          pendingUnlock: () => {},
        });
        return;
      }

      const res = await authenticateWithBiometrics();
      if (res.success && res.pin) {
        await handleVerifyEnteredPin(res.pin, true);
        return;
      }

      if (res.error) {
        toast(res.error, { icon: '👆', duration: 3500 });
      }
    } catch {
      toast('Biometria indisponível. Use seu código de 6 dígitos para entrar.', { icon: '🔑' });
    } finally {
      setIsVerifying(false);
    }
  }, [isVerifying, pin, handleVerifyEnteredPin]);

  // Auto-prompt biometrics immediately when opening the app if previously configured
  const hasAutoTriggeredBioRef = useRef(false);

  useEffect(() => {
    if (viewMode !== 'pin') return;

    isBiometricsSupported().then((supported) => {
      setIsBioSupported(supported);
      const enabled = isBiometricsEnabled();
      setIsBioEnabled(enabled);

      if (enabled && !hasAutoTriggeredBioRef.current) {
        hasAutoTriggeredBioRef.current = true;
        const timer = setTimeout(() => {
          handleBiometricLogin();
        }, 350);
        return () => clearTimeout(timer);
      }
    });
  }, [viewMode, handleBiometricLogin]);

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

      if (res.success && res.request) {
        setRegSuccessData({
          id: res.request.id,
          name: regName.trim(),
          whatsapp: cleanPhone,
          message: res.message,
        });
        toast.success('Conta criada com sucesso!', {
          icon: '🎉',
          duration: 3500,
        });
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error('Falha ao registrar conta. Verifique sua conexão.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] max-h-[100dvh] w-full bg-[#fbfaff] flex flex-col items-center justify-between p-3 sm:p-4 selection:bg-purple-600 selection:text-white overflow-hidden select-none">
      {/* Top Purple Waves (fixed decorative background) */}
      <div className="absolute top-0 left-0 right-0 h-24 sm:h-32 overflow-hidden pointer-events-none z-0">
        <svg
          viewBox="0 0 500 150"
          preserveAspectRatio="none"
          className="w-full h-full text-[#4a12ba] opacity-95"
        >
          <path
            d="M0,0 L500,0 L500,28 C380,85 290,15 160,70 C70,110 0,100 0,100 Z"
            fill="currentColor"
          />
        </svg>
        <svg
          viewBox="0 0 500 150"
          preserveAspectRatio="none"
          className="w-full h-full text-[#6b2bf0] opacity-80 absolute top-0 left-0"
        >
          <path
            d="M0,0 L500,0 L500,10 C360,65 260,25 140,75 C50,115 0,70 0,70 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* Bottom Purple Waves (fixed decorative background) */}
      <div className="absolute bottom-0 left-0 right-0 h-20 sm:h-28 overflow-hidden pointer-events-none z-0">
        <svg
          viewBox="0 0 500 120"
          preserveAspectRatio="none"
          className="w-full h-full text-[#4a12ba] opacity-95"
        >
          <path
            d="M0,70 C130,30 280,105 500,15 L500,120 L0,120 Z"
            fill="currentColor"
          />
        </svg>
        <svg
          viewBox="0 0 500 120"
          preserveAspectRatio="none"
          className="w-full h-full text-[#6b2bf0] opacity-85 absolute bottom-0 left-0"
        >
          <path
            d="M0,85 C150,45 320,115 500,35 L500,120 L0,120 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* Background Soft Ambient Purple Glows */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#6332ec]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Spacer to balance perfectly inside 100dvh */}
      <div className="w-full shrink-0 h-1 sm:h-2" />

      {/* Main Content Container - 100% Centered and Fixed within Viewport */}
      <div className="relative z-10 w-full max-w-[320px] sm:max-w-[340px] flex flex-col items-center text-center my-auto">
        {/* Logo Squircle with Padlock Badge (Concept 1: 3D Digital Wallet & Neon Card) */}
        <div className="relative mb-2 flex justify-center shrink-0">
          <div className="relative animate-in zoom-in-90 duration-300">
            {/* Outer dark glossy squircle border */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-[20px] sm:rounded-[22px] overflow-hidden shadow-xl shadow-purple-950/30 border-2 border-purple-400/40 bg-[#1d0356] flex items-center justify-center">
              <img
                src={appLogoImg}
                alt="Contas em Dia"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/pwa-512x512.png';
                }}
              />
            </div>

            {/* Padlock circular badge */}
            <div className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full bg-white shadow-md shadow-purple-900/30 border-2 border-purple-100 flex items-center justify-center text-[#6332ec]">
              <Lock className="w-3 h-3 stroke-[2.5]" />
            </div>
          </div>
        </div>

        {/* Headings */}
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 leading-tight">
          Bem-vindo <span className="text-[#6332ec]">de volta!</span>
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium max-w-[280px] sm:max-w-xs mx-auto leading-tight">
          {viewMode === 'pin'
            ? 'Digite seu código de 6 dígitos para acessar sua conta e continuar no controle das suas finanças.'
            : 'Criar cadastro com código de 6 dígitos para aprovação do administrador.'}
        </p>

        {/* ============================================================== */}
        {/* VIEW 1: TECLADO DE 6 DÍGITOS CENTRALIZADO E FIXO               */}
        {/* ============================================================== */}
        {viewMode === 'pin' && (
          <div className="w-full flex flex-col items-center mt-2.5 animate-in fade-in duration-200">
            {/* 6 Digit Display Slots */}
            <div
              className={`flex items-center justify-center gap-1.5 sm:gap-2 mb-1 transition-transform ${
                isPinError ? 'animate-shake' : ''
              }`}
            >
              {[0, 1, 2, 3, 4, 5].map((index) => {
                const hasDigit = index < pin.length;
                const isCurrent = index === pin.length;
                return (
                  <div
                    key={index}
                    className={`w-9 h-11 sm:w-10 sm:h-12 rounded-xl border-2 flex items-center justify-center transition-all ${
                      isPinError
                        ? 'border-rose-400 bg-rose-50'
                        : hasDigit
                        ? 'border-[#6332ec] bg-white shadow-sm shadow-purple-600/20 scale-105'
                        : isCurrent
                        ? 'border-[#6332ec] bg-purple-50/50 shadow-2xs animate-pulse'
                        : 'border-purple-200/70 bg-purple-50/30'
                    }`}
                  >
                    <span
                      className={`rounded-full transition-all ${
                        hasDigit
                          ? 'w-2.5 h-2.5 bg-[#6332ec] shadow-xs'
                          : 'w-2 h-2 bg-purple-200'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Prompt or Error Message */}
            <div className="h-5 mb-1 flex items-center justify-center text-[11px]">
              {isVerifying ? (
                <span className="text-[#6332ec] font-bold flex items-center gap-1 animate-pulse">
                  <KeyRound className="w-3 h-3" />
                  Verificando acesso...
                </span>
              ) : pinErrorMessage ? (
                <span className="text-rose-600 font-bold flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px]">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {pinErrorMessage}
                </span>
              ) : (
                <span className="text-[#6332ec] font-bold tracking-tight">
                  Toque nos números para entrar
                </span>
              )}
            </div>

            {/* Dark Navy-Purple Numeric Keypad */}
            <div className="w-full grid grid-cols-3 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
              {keys.map((k, i) => {
                if (k === 'clear') {
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={handleClear}
                      disabled={pin.length === 0 || isVerifying}
                      className="h-10.5 sm:h-12 rounded-xl sm:rounded-2xl bg-[#1a133d] hover:bg-[#251b54] active:bg-[#6332ec] text-purple-200 text-[11px] sm:text-xs font-bold flex items-center justify-center border border-purple-900/30 shadow-sm shadow-purple-950/20 transition-all active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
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
                      className="h-10.5 sm:h-12 rounded-xl sm:rounded-2xl bg-[#1a133d] hover:bg-[#251b54] active:bg-[#6332ec] text-purple-300 flex items-center justify-center border border-purple-900/30 shadow-sm shadow-purple-950/20 transition-all active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                      title="Apagar dígito"
                    >
                      <Delete className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  );
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleNumber(k)}
                    disabled={isVerifying}
                    className="h-10.5 sm:h-12 rounded-xl sm:rounded-2xl bg-[#1a133d] hover:bg-[#251b54] active:bg-[#6332ec] border border-purple-900/30 text-white text-xl sm:text-2xl font-black flex items-center justify-center transition-all active:scale-92 shadow-sm shadow-purple-950/20 cursor-pointer select-none"
                  >
                    {k}
                  </button>
                );
              })}
            </div>

            {/* 🔐 Biometric Login Button: Entrar com digital / Face ID */}
            <button
              type="button"
              onClick={handleBiometricLogin}
              disabled={isVerifying}
              className="w-full max-w-[320px] py-1.5 rounded-xl text-xs font-bold text-[#6332ec] hover:text-[#4d16c9] hover:bg-purple-100/50 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer mb-1 border border-purple-200/50 bg-purple-50/30 shadow-2xs"
            >
              <Fingerprint className="w-4 h-4 text-[#6332ec]" />
              <span>🔐 Entrar com digital</span>
            </button>

            {/* 🔑 Forgot 6-digit PIN button */}
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(true)}
              className="text-[11px] font-semibold text-[#6332ec] hover:text-[#4d16c9] hover:underline flex items-center justify-center gap-1 py-0.5 cursor-pointer mb-1"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Esqueceu seu código de 6 dígitos?</span>
            </button>

            {/* Divider: "ou" */}
            <div className="flex items-center gap-2.5 w-full mb-1.5">
              <div className="h-px bg-purple-200/80 flex-1" />
              <span className="text-[11px] font-bold text-[#6332ec]">ou</span>
              <div className="h-px bg-purple-200/80 flex-1" />
            </div>

            {/* Action Buttons - fixed and centered */}
            <div className="w-full flex flex-col gap-1.5">
              {/* Button 1: Solid Vibrant Purple */}
              <button
                type="button"
                onClick={() => {
                  setViewMode('register');
                  setRegSuccessData(null);
                }}
                className="w-full py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/25 active:scale-95 transition-all cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Não tem acesso? Solicitar Cadastro</span>
              </button>

              {/* Button 2: Lavender Border / Frosted */}
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full py-2 rounded-xl sm:rounded-2xl border border-purple-300/80 bg-purple-50/50 hover:bg-purple-100/60 text-[#6332ec] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#6332ec]" />
                <span>Baixar / Instalar Aplicativo no Celular</span>
              </button>

              {/* Discreet TI & Error Log Diagnostics Link */}
              <div className="pt-0.5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsErrorLogOpen(true)}
                  className="text-[10px] text-slate-400 hover:text-[#6332ec] flex items-center gap-1 transition-colors cursor-pointer py-0.5 px-2 rounded-lg hover:bg-purple-50/80 font-medium"
                  title="Ver relatório de erros e diagnósticos para a equipe de TI"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Central de Erros / Suporte TI</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: CADASTRO COM CÓDIGO DE 6 DÍGITOS                       */}
        {/* ============================================================== */}
        {viewMode === 'register' && (
          <div className="w-full max-w-[340px] mt-2 animate-in fade-in duration-200 max-h-[72dvh] overflow-y-auto no-scrollbar">
            {regSuccessData ? (
              /* Success confirmation after registration */
              <div className="p-4 bg-white border border-purple-200 rounded-2xl space-y-3 shadow-xl shadow-purple-900/10 text-center">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto shadow-2xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div>
                  <h3 className="text-sm font-black text-slate-900">Conta Criada com Sucesso!</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Olá, <strong className="text-slate-900">{regSuccessData.name}</strong>! Sua conta foi
                    configurada de forma 100% independente e com banco de dados isolado e privativo.
                  </p>
                  <p className="text-[11px] text-emerald-700 mt-1 font-semibold">
                    Suas contas e finanças ficam protegidas e acessíveis apenas pelo seu código de 6 dígitos.
                  </p>
                </div>

                <div className="bg-purple-50/50 p-2.5 rounded-xl border border-purple-100 text-left text-xs space-y-1">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>WhatsApp:</span>
                    <strong className="text-[#6332ec]">
                      {formatPhoneDisplay(regSuccessData.whatsapp)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Status da Conta:</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Ativa & Pronta
                    </span>
                  </div>
                </div>

                {/* Primary Action Button: Enter Account Directly */}
                <button
                  type="button"
                  onClick={() => {
                    const userData = {
                      id: regSuccessData.id,
                      name: regSuccessData.name,
                      whatsapp: regSuccessData.whatsapp,
                    };
                    setSessionUnlocked(true);
                    saveSession({
                      isUnlocked: true,
                      isAdmin: false,
                      user: userData,
                    });
                    onUnlocked(false, userData);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/25 transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Acessar Meu Painel Financeiro Agora</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRegSuccessData(null);
                    setViewMode('pin');
                    setPin('');
                  }}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar para o Teclado de Entrada</span>
                </button>
              </div>
            ) : (
              /* Registration Form */
              <form
                onSubmit={handleRegisterSubmit}
                className="w-full bg-white p-4 rounded-2xl border border-purple-100 shadow-xl shadow-purple-900/10 space-y-2.5 text-left"
              >
                <div className="p-2 rounded-lg bg-purple-50 border border-purple-200/80 text-[10px] text-purple-900 flex items-start gap-1.5 leading-tight">
                  <Sparkles className="w-3.5 h-3.5 text-[#6332ec] shrink-0 mt-0.5" />
                  <span>
                    Cadastre seu nome, WhatsApp e código de 6 dígitos. Após a aprovação do
                    administrador, você entrará digitando esses 6 números ou com a biometria.
                  </span>
                </div>

                {/* 1. Nome Completo */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Seu Nome Completo *
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Digite seu nome completo"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* 2. WhatsApp com DDD */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    WhatsApp (com DDD)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      value={regWhatsapp ? formatPhoneDisplay(regWhatsapp) : ''}
                      onChange={(e) => handleWhatsappChange(e.target.value)}
                      placeholder="(11) 98765-4321"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* 3. Código de 6 Dígitos */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Criar Código de 6 Dígitos (Somente números)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={regPin}
                      onChange={(e) => handleRegPinChange(e.target.value)}
                      placeholder="•••••• (6 números)"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 font-mono tracking-widest placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* 4. Confirmar Código de 6 Dígitos */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Confirmar Código de 6 Dígitos
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={regConfirmPin}
                      onChange={(e) => handleRegConfirmPinChange(e.target.value)}
                      placeholder="•••••• (repita os 6 números)"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 font-mono tracking-widest placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* Submit Registration Button */}
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/25 transition-all disabled:opacity-50 mt-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>
                    {isRegistering ? 'Enviando cadastro...' : 'Enviar Cadastro para Aprovação'}
                  </span>
                </button>

                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('pin')}
                    className="text-[11px] text-slate-500 hover:text-[#6332ec] transition-colors inline-flex items-center gap-1 cursor-pointer font-semibold"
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

      {/* Bottom Spacer to balance perfectly inside 100dvh */}
      <div className="w-full shrink-0 h-1 sm:h-2" />

      {/* Modal: Biometrics Activation Prompt */}
      {biometricsPromptData && (
        <BiometricsActivationModal
          isOpen={true}
          onClose={() => {
            const unlock = biometricsPromptData.pendingUnlock;
            setBiometricsPromptData(null);
            if (unlock) unlock();
          }}
          pin={biometricsPromptData.pin}
          user={biometricsPromptData.user}
          onSuccess={(isAdmin, user) => {
            setIsBioEnabled(true);
            setBiometricsPromptData(null);
            onUnlocked(isAdmin, user);
          }}
        />
      )}

      {/* Modal: Status Pending for Unapproved User */}
      {pendingAccountInfo && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-100 rounded-2xl p-5 max-w-xs w-full text-center space-y-3 shadow-2xl">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-2xs">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-900">Cadastro Aguardando Aprovação</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                Olá, <strong className="text-slate-900">{pendingAccountInfo.name}</strong>! Seu código de 6
                dígitos já está cadastrado, porém ainda está aguardando a aprovação do administrador no
                aplicativo.
              </p>
            </div>

            {pendingAccountInfo.whatsapp && (
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs text-slate-600">
                WhatsApp:{' '}
                <span className="text-[#6332ec] font-bold">
                  {formatPhoneDisplay(pendingAccountInfo.whatsapp)}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1.5 pt-1">
              <a
                href={getWhatsAppDirectLink(
                  ADMIN_TI_WHATSAPP,
                  `Olá! Meu nome é ${pendingAccountInfo.name} (${pendingAccountInfo.whatsapp ? formatPhoneDisplay(pendingAccountInfo.whatsapp) : ''}) e meu código de 6 dígitos no Contas em Dia está aguardando aprovação. Você pode liberar meu acesso?`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Avisar Administrador no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setPendingAccountInfo(null)}
                className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Entendido, vou aguardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RECUPERAR SENHA / ESQUECEU O CÓDIGO DE 6 DÍGITOS        */}
      {/* ============================================================== */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
          <div className="bg-white border border-purple-100 rounded-3xl w-full max-w-[340px] p-4 text-center shadow-2xl shadow-purple-950/20 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <KeyRound className="w-4 h-4 text-[#6332ec]" />
                <span>Recuperar Código de Acesso</span>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-[#6332ec] border border-purple-200/80 flex items-center justify-center mx-auto shadow-2xs">
              <KeyRound className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-900">Esqueceu sua senha?</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                O administrador <strong className="text-slate-900">Lucas</strong> pode redefinir o seu código de 6 dígitos diretamente pelo <strong className="text-[#6332ec]">Painel de Administrador</strong>.
              </p>
            </div>

            <div className="space-y-2 text-left">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                  Seu Nome
                </label>
                <input
                  type="text"
                  value={forgotName}
                  onChange={(e) => setForgotName(e.target.value)}
                  placeholder="Digite seu nome"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                  Seu WhatsApp
                </label>
                <input
                  type="tel"
                  value={forgotPhone ? formatPhoneDisplay(forgotPhone) : ''}
                  onChange={(e) => setForgotPhone(cleanPhoneNumber(e.target.value).slice(0, 11))}
                  placeholder="(11) 98765-4321"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6332ec]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-1">
              <a
                href={getWhatsAppDirectLink(
                  ADMIN_TI_WHATSAPP,
                  `Olá, Lucas! Esqueci meu código de 6 dígitos de acesso ao app Contas em Dia. Meu nome é ${forgotName.trim() || 'Usuário'}${forgotPhone ? ` e meu WhatsApp cadastrado é ${formatPhoneDisplay(forgotPhone)}` : ''}. Você poderia trocar meu código pelo seu Painel de Administrador, por favor?`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Pedir Nova Senha com Lucas no WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Voltar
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

      {/* Error & TI Diagnostic Logs Modal */}
      <ErrorLogModal
        isOpen={isErrorLogOpen}
        onClose={() => setIsErrorLogOpen(false)}
      />
    </div>
  );
};
