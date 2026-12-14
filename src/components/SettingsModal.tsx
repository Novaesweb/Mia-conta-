import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Settings,
  DollarSign,
  Download,
  Upload,
  Trash2,
  Check,
  ShieldCheck,
  KeyRound,
  Lock,
  Cloud,
  CloudCheck,
  Smartphone,
  Sparkles,
  Bell,
  Clock,
  Smile,
  Fingerprint,
  Terminal,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  ArrowDownToLine,
  AlertCircle,
  Info,
} from 'lucide-react';
import { APP_VERSION } from '../lib/appVersion';
import {
  AppUpdateInfo,
  checkForAppUpdate,
  formatBytes,
  isAndroidNativeApp,
  publishAppUpdateConfig,
  triggerAppUpdateDownload,
} from '../lib/appUpdater';
import { UserFinancialSettings } from '../types';
import { ChangePinModal } from './ChangePinModal';
import { ErrorLogModal } from './ErrorLogModal';
import {
  isBiometricsSupported,
  isBiometricsEnabled,
  disableBiometrics,
} from '../lib/biometrics';
import {
  requestBrowserNotificationPermission,
  getNotificationPermissionStatus,
  notifyFunnyOrMotivationalPhrase,
  sendBrowserNotification,
  playNotificationSound,
  notifyMorningReminder,
  scheduleLockScreenTest,
} from '../lib/notifications';
import toast from 'react-hot-toast';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserFinancialSettings;
  onSaveSettings: (settings: UserFinancialSettings) => void;
  onExportBackupJSON: () => void;
  onImportBackupJSON: (content: string) => void;
  onClearAll: () => void;
  isFirebaseConnected?: boolean;
  onForceSyncFirebase?: () => void;
  onOpenApprovals?: () => void;
  pendingApprovalsCount?: number;
  isAdmin?: boolean;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
  onOpenWhatsNew?: () => void;
  onOpenAppInfo?: () => void;
  initialUpdateInfo?: AppUpdateInfo | null;
  onUpdateInfoChange?: (info: AppUpdateInfo | null) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onExportBackupJSON,
  onImportBackupJSON,
  onClearAll,
  isFirebaseConnected = true,
  onForceSyncFirebase,
  onOpenApprovals,
  pendingApprovalsCount = 0,
  isAdmin = false,
  hideValues = false,
  onToggleHideValues,
  onOpenWhatsNew,
  onOpenAppInfo,
  initialUpdateInfo = null,
  onUpdateInfoChange,
}) => {
  const [income, setIncome] = useState(String(settings.monthlyIncome));
  const [intervalSecs, setIntervalSecs] = useState(String(settings.phraseIntervalSeconds || 60));
  const [showBanner, setShowBanner] = useState(settings.showMotivationalBanner ?? true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isErrorLogOpen, setIsErrorLogOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>(() => getNotificationPermissionStatus());

  const [isBioSupported, setIsBioSupported] = useState(false);
  const [isBioEnabled, setIsBioEnabled] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(initialUpdateInfo);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [showPublishForm, setShowPublishForm] = useState(false);
  const [pubVersion, setPubVersion] = useState('');
  const [pubUrl, setPubUrl] = useState('');
  const [pubNotes, setPubNotes] = useState('');
  const [isPublishingUpdate, setIsPublishingUpdate] = useState(false);
  const isNativeAndroid = isAndroidNativeApp();

  const handlePublishUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubVersion.trim() || !pubUrl.trim()) {
      toast.error('Preencha a versão (ex.: 1.0.3) e o link do APK.');
      return;
    }
    setIsPublishingUpdate(true);
    try {
      await publishAppUpdateConfig({
        latestVersion: pubVersion,
        downloadUrl: pubUrl,
        releaseNotes: pubNotes,
      });
      toast.success(`Atualização v${pubVersion.replace(/^v/i, '')} disparada para todos os celulares!`, {
        icon: '🚀',
        duration: 5000,
      });
      setShowPublishForm(false);
      setPubVersion('');
      setPubUrl('');
      setPubNotes('');
      await handleCheckUpdates(true);
    } catch {
      toast.error('Erro ao publicar atualização no Firebase.');
    } finally {
      setIsPublishingUpdate(false);
    }
  };

  useEffect(() => {
    if (initialUpdateInfo) {
      setUpdateInfo(initialUpdateInfo);
    }
  }, [initialUpdateInfo]);

  const handleCheckUpdates = async (silent = false) => {
    setIsCheckingUpdate(true);
    setUpdateError(null);
    try {
      const info = await checkForAppUpdate();
      setUpdateInfo(info);
      onUpdateInfoChange?.(info);
      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      setLastCheckedAt(now);
      if (!silent) {
        if (info.hasUpdate) {
          toast.success(`Nova versão v${info.latestVersion} disponível!`, { icon: '🚀' });
        } else {
          toast.success(`Seu app já está atualizado (v${info.currentVersion}).`, { icon: '✅' });
        }
      }
    } catch {
      setUpdateError('Sem conexão para verificar atualizações no momento.');
      if (!silent) {
        toast.error('Sem conexão para verificar atualizações.');
      }
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleDownloadUpdate = () => {
    const targetUrl = updateInfo?.downloadUrl || updateInfo?.releasePageUrl;
    if (!targetUrl) return;
    toast.success('Iniciando download da atualização! Ao concluir, toque no arquivo para atualizar sem perder seus dados.', {
      icon: '📲',
      duration: 6000,
    });
    triggerAppUpdateDownload(targetUrl);
  };

  useEffect(() => {
    if (isOpen) {
      setNotifStatus(getNotificationPermissionStatus());
      isBiometricsSupported().then((supported) => {
        setIsBioSupported(supported);
        setIsBioEnabled(isBiometricsEnabled());
      });
      if (!updateInfo) {
        handleCheckUpdates(true);
      }
    }
  }, [isOpen]);

  const handleToggleBiometrics = () => {
    if (isBioEnabled) {
      disableBiometrics();
      setIsBioEnabled(false);
      toast.success('Desbloqueio por biometria desativado.', { icon: '🔒' });
    } else {
      toast('Para ativar a biometria, entre com seu código de 6 dígitos no login.', {
        icon: '🔐',
        duration: 4000,
      });
    }
  };

  const handleRequestNotif = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      toast.success('Notificações ativadas no dispositivo!', { icon: '🔔' });
    } else {
      toast.error('Permissão de notificação negada ou bloqueada no navegador.');
    }
  };

  const handleTest3Days = () => {
    sendBrowserNotification('⏰ Falta 3 dias para vencer: Conta de Teste', {
      body: 'A conta "Exemplo de Parcela" de R$ 120,00 vence em 3 dias. Toque para conferir no Contas em Dia!',
      tag: `test-3days-${Date.now()}`,
    });
    playNotificationSound('alert');
    toast('Notificação de 3 dias enviada para teste!', { icon: '⏰' });
  };

  const handleTestPhrase = () => {
    const text = notifyFunnyOrMotivationalPhrase();
    toast(text, { icon: '😂' });
  };

  const handleTestMorning = () => {
    notifyMorningReminder(2, 340);
    toast.success('Notificação de Bom Dia enviada com áudio e vibração!', { icon: '☀️' });
  };

  const handleTestLockScreen = async () => {
    toast('Bloqueie a tela do seu celular AGORA! A notificação chegará em 5 segundos...', {
      icon: '📲',
      duration: 6000,
    });
    await scheduleLockScreenTest(5);
  };

  const handleTestSound = () => {
    playNotificationSound('morning');
    toast.success('Áudio de notificação reproduzido!', { icon: '🎵' });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleManualSync = async () => {
    if (!onForceSyncFirebase) return;
    setIsSyncing(true);
    try {
      await onForceSyncFirebase();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedIncome = parseFloat(income.replace(',', '.'));
    const parsedInterval = parseInt(intervalSecs, 10);

    onSaveSettings({
      monthlyIncome: !isNaN(parsedIncome) && parsedIncome >= 0 ? parsedIncome : settings.monthlyIncome,
      currency: 'BRL',
      phraseIntervalSeconds: !isNaN(parsedInterval) && parsedInterval >= 10 ? parsedInterval : 60,
      showMotivationalBanner: showBanner,
    });
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportBackupJSON(content);
        onClose();
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <div className="p-1.5 rounded-lg bg-indigo-600/20 text-indigo-400">
              <Settings className="w-4 h-4" />
            </div>
            <span>Configurações do Aplicativo</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4 no-scrollbar text-xs">
          {/* App Update Section (GitHub Releases) */}
          <div
            className={`p-3 rounded-xl border space-y-2.5 transition-all ${
              updateInfo?.hasUpdate
                ? 'bg-gradient-to-r from-emerald-950/80 to-indigo-950/80 border-emerald-500/50 shadow-lg shadow-emerald-950/30'
                : 'bg-slate-800/60 border-slate-700/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-white font-bold">
                <RefreshCw
                  className={`w-4 h-4 ${
                    updateInfo?.hasUpdate ? 'text-emerald-400' : 'text-indigo-400'
                  } ${isCheckingUpdate ? 'animate-spin' : ''}`}
                />
                <span>Atualização do Aplicativo</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900/90 text-slate-300 border border-slate-700 font-mono font-bold">
                  v{APP_VERSION}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    updateInfo?.hasUpdate
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                      : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                  }`}
                >
                  {updateInfo?.hasUpdate
                    ? `Nova v${updateInfo.latestVersion}`
                    : isNativeAndroid
                    ? 'Android'
                    : 'Atualizado'}
                </span>
              </div>
            </div>

            {updateInfo?.hasUpdate ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-slate-900/70 border border-emerald-500/30 space-y-1">
                  <p className="text-emerald-300 font-bold text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Nova atualização disponível: v{updateInfo.latestVersion}</span>
                  </p>
                  {updateInfo.releaseNotes ? (
                    <p className="text-[11px] text-slate-300 whitespace-pre-line leading-relaxed max-h-24 overflow-y-auto">
                      {updateInfo.releaseNotes}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Baixe a nova versão e instale por cima do aplicativo atual sem perder nenhum dado.
                    </p>
                  )}
                  {updateInfo.apkSizeBytes ? (
                    <p className="text-[10px] text-slate-400">
                      Arquivo: {updateInfo.apkFileName || 'Contas-em-Dia.apk'} ({formatBytes(updateInfo.apkSizeBytes)})
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadUpdate}
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 active:scale-95 transition-all cursor-pointer"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>Atualizar Aplicativo (v{updateInfo.latestVersion})</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {updateError ? (
                  <p className="text-[11px] text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{updateError}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-300 flex items-center gap-1.5 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {isCheckingUpdate
                        ? 'Verificando se há nova versão disponível...'
                        : `Seu aplicativo está na versão mais recente (v${APP_VERSION}).${
                            lastCheckedAt ? ` Verificado às ${lastCheckedAt}.` : ''
                          }`}
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  disabled={isCheckingUpdate}
                  onClick={() => handleCheckUpdates(false)}
                  className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdate ? 'Verificando...' : 'Verificar Atualizações'}</span>
                </button>
              </div>
            )}

            {isAdmin && (
              <div className="pt-2 border-t border-slate-700/60 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPublishForm((v) => !v)}
                  className="w-full text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center justify-between cursor-pointer"
                >
                  <span>👑 Enviar aviso de nova versão para celulares</span>
                  <span>{showPublishForm ? 'Fechar' : 'Abrir'}</span>
                </button>

                {showPublishForm && (
                  <form onSubmit={handlePublishUpdate} className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={pubVersion}
                      onChange={(e) => setPubVersion(e.target.value)}
                      placeholder="Nova versão (ex.: 1.0.3)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="url"
                      value={pubUrl}
                      onChange={(e) => setPubUrl(e.target.value)}
                      placeholder="Link direto do novo APK (Drive, GitHub, etc.)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <textarea
                      rows={2}
                      value={pubNotes}
                      onChange={(e) => setPubNotes(e.target.value)}
                      placeholder="Novidades desta versão (opcional)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={isPublishingUpdate}
                      className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isPublishingUpdate ? 'Enviando aviso...' : 'Disparar Atualização Agora'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Form Financial Settings */}
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Renda Mensal Prevista (R$)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  placeholder="0,00"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Troca de Frases (segundos)
                </label>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={intervalSecs}
                  onChange={(e) => setIntervalSecs(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Exibir Frases
                </label>
                <button
                  type="button"
                  onClick={() => setShowBanner(!showBanner)}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    showBanner
                      ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${showBanner ? 'opacity-100' : 'opacity-0'}`} />
                  <span>{showBanner ? 'Ativado' : 'Oculto'}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-sm"
            >
              Salvar Preferências
            </button>
          </form>

          {/* Privacy & Eye Mode (Ocultar quanto estou devendo) */}
          {onToggleHideValues && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Modo Privacidade (Olhinho)</span>
                </h4>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    hideValues
                      ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {hideValues ? 'Valores Ocultos' : 'Valores Visíveis'}
                </span>
              </div>
              <div className="p-3 bg-slate-800/60 border border-slate-700/60 rounded-xl flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  <p className="font-semibold text-white">Ocultar quanto estou devendo</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Substitui valores de dívidas e parcelas por bolinhas (••••••). Você também pode clicar no olhinho no topo a qualquer momento.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleHideValues}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                    hideValues
                      ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                  }`}
                >
                  {hideValues ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{hideValues ? 'Mostrar' : 'Ocultar'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Notifications & Reminders Section */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Bell className="w-3.5 h-3.5 text-purple-400" />
                <span>Notificações & Lembretes no Celular</span>
              </h4>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  notifStatus === 'granted'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : notifStatus === 'denied'
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                }`}
              >
                {notifStatus === 'granted'
                  ? 'Ativadas'
                  : notifStatus === 'denied'
                  ? 'Bloqueadas'
                  : 'Pendente'}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Receba avisos automáticos 3 dias antes de vencer qualquer conta, confirmação ao pagar e frases bem-humoradas ou motivacionais (mesmo com o aplicativo desligado através do Service Worker).
            </p>

            {notifStatus !== 'granted' && (
              <button
                type="button"
                onClick={handleRequestNotif}
                className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/30 active:scale-95 transition-all"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Ativar Notificações no Dispositivo</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleTestMorning}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-purple-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                title="Testar notificação de Bom Dia com áudio"
              >
                <span>☀️</span>
                <span>Testar Bom Dia</span>
              </button>

              <button
                type="button"
                onClick={handleTestLockScreen}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                title="Testar notificação na tela bloqueada do celular (dispara em 5s)"
              >
                <span>📲</span>
                <span>Tela Bloqueada (5s)</span>
              </button>

              <button
                type="button"
                onClick={handleTestSound}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <span>🔊</span>
                <span>Ouvir Som</span>
              </button>

              <button
                type="button"
                onClick={handleTest3Days}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Testar Aviso 3 Dias</span>
              </button>
            </div>
          </div>

          {/* Security & Access PIN Section */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Segurança e Acessos</span>
            </h4>

            {onOpenApprovals && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApprovals();
                }}
                className="w-full p-2.5 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-200 border border-indigo-500/30 text-xs font-medium flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Painel de Aprovações de Usuários</span>
                </div>
                {pendingApprovalsCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 animate-pulse">
                    {pendingApprovalsCount} pendente{pendingApprovalsCount > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-[11px] text-indigo-400 font-semibold">Gerenciar</span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsChangePinOpen(true)}
              className="w-full p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-medium flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                <span>Alterar Código de 6 Dígitos</span>
              </div>
              <span className="text-[11px] text-indigo-400 font-semibold">Modificar</span>
            </button>

            {isBioSupported && (
              <button
                type="button"
                onClick={handleToggleBiometrics}
                className="w-full p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-medium flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-3.5 h-3.5 text-purple-400" />
                  <span>Desbloqueio por Biometria (Digital / Face ID)</span>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    isBioEnabled
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-slate-700 text-slate-400 border-slate-600'
                  }`}
                >
                  {isBioEnabled ? 'Ativada' : 'Desativada'}
                </span>
              </button>
            )}

            {/* Informações, Dicas & Guia do App */}
            {onOpenAppInfo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAppInfo();
                }}
                className="w-full p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-indigo-500/30 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-sky-400" />
                  <span>Informações, Dicas & Guia do App</span>
                </div>
                <span className="text-[10px] text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-full font-bold border border-sky-500/30">
                  Ver
                </span>
              </button>
            )}

            {/* What's New / Novidades da Versão */}
            {onOpenWhatsNew && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWhatsNew();
                }}
                className="w-full p-2.5 rounded-lg bg-gradient-to-r from-purple-900/40 to-indigo-900/40 hover:from-purple-900/60 hover:to-indigo-900/60 text-slate-200 border border-purple-500/40 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Novidades da Versão (O que há de novo)</span>
                </div>
                <span className="text-[10px] text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full font-bold border border-amber-500/30">
                  v{APP_VERSION}
                </span>
              </button>
            )}

            {/* Central de Erros & Diagnóstico TI */}
            <button
              type="button"
              onClick={() => setIsErrorLogOpen(true)}
              className="w-full p-2.5 rounded-lg bg-purple-950/40 hover:bg-purple-900/50 text-purple-200 border border-purple-800/50 text-xs font-medium flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-purple-400" />
                <span>Central de Erros & Diagnóstico TI</span>
              </div>
              <span className="text-[10px] text-purple-300 bg-purple-900/60 px-2 py-0.5 rounded-full font-mono font-bold">
                Logs & Suporte
              </span>
            </button>

            {/* Exclusive Admin Section: Lucas Alencar */}
            {isAdmin && onOpenApprovals && (
              <div className="pt-2 border-t border-purple-900/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                    👑 Painel Admin (Lucas)
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                    Acesso Total
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenApprovals}
                  className="w-full p-2.5 rounded-lg bg-gradient-to-r from-amber-600/30 to-purple-600/30 hover:from-amber-600/40 hover:to-purple-600/40 text-white border border-amber-500/40 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span>Gestão de Contas & Usuários</span>
                  </div>
                  {pendingApprovalsCount > 0 ? (
                    <span className="bg-rose-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                      {pendingApprovalsCount} pendente(s)
                    </span>
                  ) : (
                    <span className="text-slate-400 text-[11px] font-normal">Abrir painel</span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Firebase Cloud Sync Section */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                <span>Nuvem Firebase Firestore</span>
              </h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                {isFirebaseConnected ? 'Conectado & Salvo' : 'Conectando...'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Todos os seus registros (despesas, parcelamentos e contas fixas) são gravados automaticamente e permanentemente na nuvem.
            </p>
            {onForceSyncFirebase && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="w-full p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <CloudCheck className={`w-3.5 h-3.5 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Gravando no Firebase...' : 'Confirmar & Gravar no Firebase Agora'}</span>
              </button>
            )}
          </div>

          {/* Backup Section */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Backup e Dados</span>
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportBackupJSON}
                className="p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                title="Baixar cópia de segurança completa em JSON"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Exportar JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                title="Restaurar backup a partir de arquivo JSON"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                <span>Restaurar JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            <div className="pt-2 flex items-center justify-end">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Zerar todos os dados</span>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-rose-400">Tem certeza que deseja apagar tudo?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="text-xs font-bold text-rose-400 hover:underline px-1"
                  >
                    Sim, zerar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-400 hover:text-white px-1"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Change PIN Modal */}
      <ChangePinModal
        isOpen={isChangePinOpen}
        onClose={() => setIsChangePinOpen(false)}
      />

      {/* Central de Erros & Diagnóstico TI */}
      <ErrorLogModal
        isOpen={isErrorLogOpen}
        onClose={() => setIsErrorLogOpen(false)}
      />
    </div>
  );
};
