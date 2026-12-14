import React from 'react';
import { ArrowDownToLine, Sparkles, X, ShieldCheck } from 'lucide-react';
import appLogoImg from '../assets/app-logo.png';
import { AppUpdateInfo, formatBytes, triggerAppUpdateDownload } from '../lib/appUpdater';
import toast from 'react-hot-toast';

interface AppUpdatePromptModalProps {
  updateInfo: AppUpdateInfo | null;
  isOpen: boolean;
  onDismiss: () => void;
}

export const AppUpdatePromptModal: React.FC<AppUpdatePromptModalProps> = ({
  updateInfo,
  isOpen,
  onDismiss,
}) => {
  if (!isOpen || !updateInfo || !updateInfo.hasUpdate) return null;

  const handleDownload = () => {
    const targetUrl = updateInfo.downloadUrl || updateInfo.releasePageUrl;
    if (!targetUrl) return;
    toast.success(
      'Baixando nova versão! Ao concluir o download, toque no arquivo para atualizar sem perder seus dados.',
      { icon: '🚀', duration: 6000 }
    );
    triggerAppUpdateDownload(targetUrl);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
        {/* Top Gradient Header */}
        <div className="relative bg-gradient-to-br from-[#4c1d95] via-[#6332ec] to-emerald-600 p-5 text-white text-center">
          <button
            type="button"
            onClick={onDismiss}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 rounded-2xl overflow-hidden mx-auto mb-3 shadow-xl border-2 border-white/30 bg-[#4c1d95]">
            <img
              src={appLogoImg}
              alt="Contas em Dia"
              className="w-full h-full object-cover"
            />
          </div>

          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 mb-1.5">
            <Sparkles className="w-3 h-3" />
            Nova Atualização Disponível
          </span>

          <h2 className="text-lg font-black tracking-tight">
            Contas em Dia v{updateInfo.latestVersion}
          </h2>
          <p className="text-[11px] text-purple-100 mt-0.5">
            Versão atual: <span className="font-mono font-bold">v{updateInfo.currentVersion}</span> → Nova:{' '}
            <span className="font-mono font-bold text-emerald-300">v{updateInfo.latestVersion}</span>
          </p>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1.5">
            <p className="text-xs font-bold text-white">O que há nesta atualização:</p>
            <p className="text-[11px] text-slate-300 whitespace-pre-line leading-relaxed max-h-32 overflow-y-auto">
              {updateInfo.releaseNotes ||
                'Melhorias de desempenho, visual atualizado e novos recursos para o Contas em Dia.'}
            </p>
            {updateInfo.apkSizeBytes ? (
              <p className="text-[10px] text-slate-400 pt-1">
                Tamanho do instalador: {formatBytes(updateInfo.apkSizeBytes)}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>Atualização segura: seus dados e contas continuam salvos.</span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>Baixar e Atualizar Agora</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Lembrar Depois
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
