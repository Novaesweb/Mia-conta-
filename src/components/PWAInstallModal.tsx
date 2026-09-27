import React from 'react';
import {
  X,
  Download,
  Smartphone,
  Share2,
  PlusSquare,
  CheckCircle2,
  Laptop,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';
import toast from 'react-hot-toast';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ isOpen, onClose }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    const result = await install();
    if (result === 'accepted') {
      toast.success('Aplicativo instalado com sucesso no seu dispositivo!', {
        icon: '📱',
        duration: 4000,
      });
      onClose();
    } else if (result === 'dismissed') {
      toast('Instalação cancelada.', { icon: 'ℹ️' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden p-0.5 bg-gradient-to-tr from-indigo-600 to-emerald-500 shadow-md shadow-indigo-600/20 shrink-0">
              <img
                src="/app-logo.jpg"
                alt="Contas em Dia"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-[10px]"
              />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                <span>Instalar Contas em Dia</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </h2>
              <p className="text-xs text-slate-400">
                Use como um aplicativo nativo no celular ou computador
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
          {isInstalled ? (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">Aplicativo Já Instalado!</h3>
              <p className="text-xs text-slate-300">
                O Contas em Dia já está funcionando como aplicativo independente no seu dispositivo.
              </p>
            </div>
          ) : (
            <>
              {/* Vantagens do App */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start gap-2">
                  <Smartphone className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block text-[11px]">Acesso Rápido</strong>
                    <span className="text-slate-400 text-[10px]">Ícone direto na tela inicial</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block text-[11px]">Tela Cheia</strong>
                    <span className="text-slate-400 text-[10px]">Sem barras de navegador</span>
                  </div>
                </div>
              </div>

              {/* 1-Click Install Button (Chromium / Android / Desktop) */}
              {isInstallable && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/60 to-emerald-950/60 border border-indigo-500/30 space-y-2 text-center">
                  <span className="text-xs font-semibold text-indigo-300 block">
                    Seu navegador suporta instalação com 1 toque:
                  </span>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 active:scale-95 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Instalar Aplicativo Agora</span>
                  </button>
                </div>
              )}

              {/* Guide for iOS (iPhone / iPad Safari) */}
              {isIOS && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-left text-xs">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold">
                    <Smartphone className="w-4 h-4" />
                    <span>Como instalar no iPhone ou iPad:</span>
                  </div>

                  <ol className="space-y-2 text-slate-300">
                    <li className="flex items-start gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                      <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                        1
                      </span>
                      <span>
                        No Safari, toque no botão <strong>Compartilhar</strong> (ícone{' '}
                        <Share2 className="w-3.5 h-3.5 inline text-indigo-400 mx-0.5" /> na barra
                        inferior).
                      </span>
                    </li>

                    <li className="flex items-start gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                      <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                        2
                      </span>
                      <span>
                        Role a lista para baixo e toque em{' '}
                        <strong className="text-white">"Adicionar à Tela de Início"</strong> (
                        <PlusSquare className="w-3.5 h-3.5 inline text-emerald-400 mx-0.5" />).
                      </span>
                    </li>

                    <li className="flex items-start gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                      <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                        3
                      </span>
                      <span>
                        Toque em <strong className="text-emerald-400">"Adicionar"</strong> no canto
                        superior direito. Pronto!
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {/* Guide for Android Chrome if prompt is not immediately active */}
              {isAndroid && !isInstallable && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-left text-xs">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <Smartphone className="w-4 h-4" />
                    <span>Como instalar no Android:</span>
                  </div>

                  <ol className="space-y-2 text-slate-300">
                    <li className="flex items-start gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                      <span className="w-5 h-5 rounded-full bg-emerald-600/30 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                        1
                      </span>
                      <span>
                        Toque nos <strong>três pontinhos (⋮)</strong> no canto superior do Google
                        Chrome.
                      </span>
                    </li>

                    <li className="flex items-start gap-2 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                      <span className="w-5 h-5 rounded-full bg-emerald-600/30 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0">
                        2
                      </span>
                      <span>
                        Selecione <strong className="text-white">"Instalar aplicativo"</strong> ou{' '}
                        <strong className="text-white">"Adicionar à tela inicial"</strong>.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {/* Guide for Desktop Computer (Chrome / Edge) */}
              {!isIOS && !isAndroid && !isInstallable && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-left text-xs">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold">
                    <Laptop className="w-4 h-4" />
                    <span>No Computador (Chrome ou Edge):</span>
                  </div>
                  <p className="text-slate-300">
                    Clique no ícone de <strong>Instalar</strong> localizado na barra de endereço do
                    navegador (ao lado da estrela de favoritos) ou vá em <strong>Menu (⋮) ➔ Instalar Contas em Dia</strong>.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {isInstalled ? 'Modo Aplicativo Ativo' : 'Instale para melhor experiência'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
