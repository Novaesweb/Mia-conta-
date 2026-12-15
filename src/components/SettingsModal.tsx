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
  Sparkles,
  Bell,
  Clock,
  Fingerprint,
  Terminal,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  ArrowDownToLine,
  AlertCircle,
  Info,
  ChevronRight,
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
  refreshNativeNotificationPermission,
  getExactAlarmPermissionStatus,
  openExactAlarmSettings,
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
  const [exactAlarmStatus, setExactAlarmStatus] = useState<'granted' | 'denied' | 'unsupported'>('unsupported');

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

  const fileInputRef = useRef<HTMLInputElement>(null);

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
    toast.success(
      'Iniciando download da atualização! Ao concluir, toque no arquivo para atualizar sem perder seus dados.',
      { icon: '📲', duration: 6000 }
    );
    triggerAppUpdateDownload(targetUrl);
  };

  const handlePublishUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubVersion.trim() || !pubUrl.trim()) {
      toast.error('Preencha a versão (ex.: 1.0.4) e o link do APK.');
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
    if (isOpen) {
      refreshNativeNotificationPermission().then((status) => setNotifStatus(status));
      getExactAlarmPermissionStatus().then((status) => setExactAlarmStatus(status));
      isBiometricsSupported().then((supported) => {
        setIsBioSupported(supported);
        setIsBioEnabled(isBiometricsEnabled());
      });
      if (!updateInfo) {
        handleCheckUpdates(true);
      }
    }
  }, [isOpen]);

  const handleOpenExactAlarm = async () => {
    const res = await openExactAlarmSettings();
    setExactAlarmStatus(res);
    if (res === 'granted') {
      toast.success('Alarmes exatos liberados para tela bloqueada!', { icon: '⏰' });
    } else {
      toast('Ative "Permitir definir alarmes e lembretes" para o Contas em Dia na tela do Android.', {
        icon: '⚙️',
        duration: 5000,
      });
    }
  };

  const handleToggleBiometrics = () => {
    if (isBioEnabled) {
      disableBiometrics();
      setIsBioEnabled(false);
      toast.success('Desbloqueio por biometria desativado.', { icon: '🔒' });
    } else {
      toast('Para ativar a biometria, entre com seu código de 6 dígitos na tela de login e aceite a ativação.', {
        icon: '🔐',
        duration: 4500,
      });
    }
  };

  const handleRequestNotif = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      toast.success('Notificações ativadas no dispositivo!', { icon: '🔔' });
    } else {
      toast.error('Permissão de notificação negada. Ative nas configurações do Android.');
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

  const handleTestMorning = () => {
    notifyMorningReminder(2, 340);
    toast.success('Notificação de Bom Dia enviada!', { icon: '☀️' });
  };

  const handleTestLockScreen = async () => {
    toast('Bloqueie a tela do celular AGORA! A notificação chegará em 5 segundos...', {
      icon: '📲',
      duration: 6000,
    });
    await scheduleLockScreenTest(5);
  };

  const handleTestSound = () => {
    playNotificationSound('morning');
    toast.success('Áudio de notificação reproduzido!', { icon: '🎵' });
  };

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#f6f7fb] rounded-t-[30px] sm:rounded-3xl w-full max-w-md max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden border border-white/60">
        {/* Modern Purple Fintech Header */}
        <div className="bg-gradient-to-r from-[#4c1d95] via-[#6332ec] to-[#7c3aed] px-5 pt-4 pb-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shadow-inner">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight leading-tight">Configurações</h2>
              <p className="text-[11px] text-purple-100 font-medium">
                Contas em Dia • v{APP_VERSION} {isNativeAndroid ? '(Android)' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white active:scale-90 transition-all cursor-pointer"
            aria-label="Fechar configurações"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Scrollable Android-style Grouped Cards */}
        <div className="p-4 overflow-y-auto space-y-3.5 no-scrollbar text-xs flex-1">
          {/* 1. Atualização do Aplicativo */}
          <div
            className={`p-4 rounded-2xl border shadow-xs space-y-3 transition-all ${
              updateInfo?.hasUpdate
                ? 'bg-gradient-to-br from-emerald-50 to-purple-50 border-emerald-300'
                : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    updateInfo?.hasUpdate
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-purple-100 text-[#6332ec]'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-xs">Atualização do Aplicativo</h3>
                  <p className="text-[10px] text-slate-500 font-medium">Versão instalada: v{APP_VERSION}</p>
                </div>
              </div>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                  updateInfo?.hasUpdate
                    ? 'bg-emerald-500 text-white animate-pulse'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {updateInfo?.hasUpdate ? `Nova v${updateInfo.latestVersion}` : 'Atualizado'}
              </span>
            </div>

            {updateInfo?.hasUpdate ? (
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-1">
                  <p className="text-emerald-700 font-bold text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Nova versão v{updateInfo.latestVersion} pronta para baixar!</span>
                  </p>
                  <p className="text-[11px] text-slate-600 whitespace-pre-line leading-relaxed max-h-24 overflow-y-auto">
                    {updateInfo.releaseNotes ||
                      'Baixe a nova versão e instale por cima do aplicativo atual sem perder nenhum dado.'}
                  </p>
                  {updateInfo.apkSizeBytes ? (
                    <p className="text-[10px] text-slate-400">
                      {updateInfo.apkFileName || 'Contas-em-Dia.apk'} ({formatBytes(updateInfo.apkSizeBytes)})
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadUpdate}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>Baixar e Atualizar (v{updateInfo.latestVersion})</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {updateError ? (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{updateError}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {isCheckingUpdate
                        ? 'Verificando se há nova versão disponível...'
                        : `Você está na versão mais recente (v${APP_VERSION}).${
                            lastCheckedAt ? ` Verificado às ${lastCheckedAt}.` : ''
                          }`}
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  disabled={isCheckingUpdate}
                  onClick={() => handleCheckUpdates(false)}
                  className="w-full py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#6332ec] border border-purple-200/80 font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdate ? 'Verificando...' : 'Verificar Atualizações'}</span>
                </button>
              </div>
            )}

            {isAdmin && (
              <div className="pt-2.5 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPublishForm((v) => !v)}
                  className="w-full text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center justify-between cursor-pointer"
                >
                  <span>👑 Disparar nova versão para celulares (Admin)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100">
                    {showPublishForm ? 'Fechar' : 'Abrir'}
                  </span>
                </button>

                {showPublishForm && (
                  <form onSubmit={handlePublishUpdate} className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={pubVersion}
                      onChange={(e) => setPubVersion(e.target.value)}
                      placeholder="Nova versão (ex.: 1.0.4)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:border-[#6332ec]"
                    />
                    <input
                      type="url"
                      value={pubUrl}
                      onChange={(e) => setPubUrl(e.target.value)}
                      placeholder="Link direto do APK (Google Drive, GitHub, etc.)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:border-[#6332ec]"
                    />
                    <textarea
                      rows={2}
                      value={pubNotes}
                      onChange={(e) => setPubNotes(e.target.value)}
                      placeholder="Novidades desta versão (opcional)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:border-[#6332ec]"
                    />
                    <button
                      type="submit"
                      disabled={isPublishingUpdate}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isPublishingUpdate ? 'Enviando aviso...' : 'Disparar Atualização Agora'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* 2. Preferências Financeiras */}
          <form onSubmit={handleSave} className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs">Preferências Financeiras</h3>
                <p className="text-[10px] text-slate-500">Limite mensal e exibição de frases</p>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-[11px]">
                Renda Mensal Prevista (R$)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  placeholder="0,00"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:border-[#6332ec] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1 text-[11px]">
                  Troca de Frases (seg)
                </label>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={intervalSecs}
                  onChange={(e) => setIntervalSecs(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-[#6332ec] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1 text-[11px]">
                  Frases no Topo
                </label>
                <button
                  type="button"
                  onClick={() => setShowBanner(!showBanner)}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                    showBanner
                      ? 'bg-purple-50 border-purple-300 text-[#6332ec]'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${showBanner ? 'opacity-100' : 'opacity-0'}`} />
                  <span>{showBanner ? 'Ativado' : 'Oculto'}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#581edb] to-[#7c3aed] hover:from-[#4c1d95] hover:to-[#6d28d9] text-white font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              Salvar Preferências
            </button>
          </form>

          {/* 3. Privacidade (Modo Olhinho) */}
          {onToggleHideValues && (
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#6332ec] flex items-center justify-center shrink-0">
                  {hideValues ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="font-extrabold text-slate-900 text-xs">Modo Privacidade (Olhinho)</p>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {hideValues ? 'Valores ocultos com ••••••' : 'Ocultar valores em locais públicos'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleHideValues}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all active:scale-95 cursor-pointer ${
                  hideValues
                    ? 'bg-[#6332ec] text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {hideValues ? 'Mostrar' : 'Ocultar'}
              </button>
            </div>
          )}

          {/* 4. Notificações & Lembretes no Android */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-xs">Notificações no Celular</h3>
                  <p className="text-[10px] text-slate-500">Alertas 3 dias antes e no vencimento</p>
                </div>
              </div>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                  notifStatus === 'granted'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : notifStatus === 'denied'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {notifStatus === 'granted' ? 'Ativadas' : notifStatus === 'denied' ? 'Bloqueadas' : 'Pendente'}
              </span>
            </div>

            {notifStatus !== 'granted' && (
              <button
                type="button"
                onClick={handleRequestNotif}
                className="w-full py-2.5 rounded-xl bg-[#6332ec] hover:bg-[#5224d6] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Ativar Notificações no Android</span>
              </button>
            )}

            {isNativeAndroid && exactAlarmStatus === 'denied' && (
              <button
                type="button"
                onClick={handleOpenExactAlarm}
                className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Liberar Alarmes na Tela Bloqueada (Android)</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTestMorning}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-[#6332ec] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <span>☀️</span>
                <span>Testar Bom Dia</span>
              </button>

              <button
                type="button"
                onClick={handleTestLockScreen}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-[#6332ec] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <span>📲</span>
                <span>Tela Bloqueada</span>
              </button>

              <button
                type="button"
                onClick={handleTestSound}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-[#6332ec] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <span>🔊</span>
                <span>Ouvir Som</span>
              </button>

              <button
                type="button"
                onClick={handleTest3Days}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-[#6332ec] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Aviso 3 Dias</span>
              </button>
            </div>
          </div>

          {/* 5. Segurança & Acesso */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-100">
            <div className="px-4 py-2.5 bg-slate-50/70 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#6332ec]" />
              <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                Segurança & Acesso
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsChangePinOpen(true)}
              className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-800">Alterar Código de 6 Dígitos</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            {isBioSupported && (
              <button
                type="button"
                onClick={handleToggleBiometrics}
                className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#6332ec] flex items-center justify-center">
                    <Fingerprint className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-800">Desbloqueio por Digital</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    isBioEnabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isBioEnabled ? 'Ativada' : 'Desativada'}
                </span>
              </button>
            )}

            {isAdmin && onOpenApprovals && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApprovals();
                }}
                className="w-full px-4 py-3 hover:bg-amber-50/50 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-800">👑 Gestão de Contas & Usuários</span>
                </div>
                {pendingApprovalsCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                    {pendingApprovalsCount} pendente(s)
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </button>
            )}
          </div>

          {/* 6. Sobre, Dicas & Suporte */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-100">
            <div className="px-4 py-2.5 bg-slate-50/70 flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#6332ec]" />
              <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                Informações & Suporte
              </span>
            </div>

            {onOpenAppInfo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAppInfo();
                }}
                className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Info className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-800">Informações, Dicas & Guia do App</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            )}

            {onOpenWhatsNew && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWhatsNew();
                }}
                className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-800">Novidades da Versão</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#6332ec] border border-purple-200">
                  v{APP_VERSION}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsErrorLogOpen(true)}
              className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Terminal className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-800">Central de Erros & Diagnóstico TI</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {/* 7. Nuvem Firebase & Backup */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-xs">Nuvem & Backup</h3>
                  <p className="text-[10px] text-slate-500">Firebase Firestore + cópia local</p>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                {isFirebaseConnected ? 'Conectado' : 'Conectando...'}
              </span>
            </div>

            {onForceSyncFirebase && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="w-full py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <CloudCheck className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar com a Nuvem Agora'}</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportBackupJSON}
                className="py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#6332ec]" />
                <span>Exportar JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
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

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Zerar todos os dados</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-rose-600 font-semibold">Apagar tudo?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="text-xs font-black text-rose-600 hover:underline px-1 cursor-pointer"
                  >
                    Sim, zerar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 px-1 cursor-pointer"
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
