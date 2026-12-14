import React from 'react';
import {
  Sparkles,
  Eye,
  Bell,
  Fingerprint,
  Cloud,
  CheckCircle2,
  X,
  ArrowRight,
  Shield,
  Zap,
  CreditCard,
  Edit3,
  Smartphone,
} from 'lucide-react';
import { APP_VERSION } from '../lib/appVersion';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
}

export const WHATS_NEW_STORAGE_KEY = 'contas_em_dia_updates_acknowledged_android_v1';

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  isOpen,
  onClose,
  hideValues,
  onToggleHideValues,
}) => {
  if (!isOpen) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(WHATS_NEW_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
    onClose();
  };

  const newFeatures = [
    {
      icon: <Smartphone className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      title: `App Android Nativo + Atualização Direta (v${APP_VERSION})`,
      badge: 'Novo App!',
      badgeColor: 'bg-emerald-600 text-white',
      description:
        'Visual renovado no formato Android nativo, nova logo, tela de Informações e verificador automático de atualizações nas Configurações sem perder seus dados!',
    },
    {
      icon: <CreditCard className="w-5 h-5 text-rose-600" />,
      bg: 'bg-rose-50 border-rose-200 text-rose-700',
      title: 'Edição Completa de Parcelas & Parcelamentos',
      badge: 'Super Prático!',
      badgeColor: 'bg-rose-600 text-white',
      description:
        'Digitou o valor ou vencimento de uma parcela errado? Agora você pode editar parcelas individuais ou reajustar todo o parcelamento com recálculo automático sem precisar apagar nada!',
    },
    {
      icon: <Eye className="w-5 h-5 text-purple-600" />,
      bg: 'bg-purple-50 border-purple-200 text-purple-700',
      title: 'Botão "Olhinho" de Privacidade',
      badge: 'Novidade!',
      badgeColor: 'bg-purple-600 text-white',
      description:
        'Oculte ou mostre os valores das suas dívidas e contas com 1 toque (••••••). Perfeito para consultar suas finanças em público com discrição total!',
      action: onToggleHideValues ? (
        <button
          type="button"
          onClick={onToggleHideValues}
          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-[#6332ec] font-bold text-xs transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Testar Olhinho ({hideValues ? 'Atualmente Oculto' : 'Atualmente Visível'})</span>
        </button>
      ) : null,
    },
    {
      icon: <Bell className="w-5 h-5 text-amber-600" />,
      bg: 'bg-amber-50 border-amber-200 text-amber-700',
      title: 'Notificações Antecipadas (3 Dias Antes)',
      badge: 'Alerta Inteligente',
      badgeColor: 'bg-amber-500 text-slate-950 font-bold',
      description:
        'Avisos automáticos com som e vibração no celular 3 dias antes do vencimento das contas para você nunca mais esquecer nem pagar juros.',
    },
    {
      icon: <Sparkles className="w-5 h-5 text-indigo-600" />,
      bg: 'bg-indigo-50 border-indigo-200 text-indigo-700',
      title: 'Ping da IA & Bom Dia Diário',
      badge: 'Exclusivo',
      badgeColor: 'bg-indigo-600 text-white',
      description:
        'Frases motivacionais e bem-humoradas toda manhã com o diagnóstico inteligente das suas contas e lembretes de parcelas do mês.',
    },
    {
      icon: <Fingerprint className="w-5 h-5 text-emerald-600" />,
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      title: 'Biometria Nativa (Face ID / Touch ID)',
      badge: 'Segurança Máxima',
      badgeColor: 'bg-emerald-600 text-white',
      description:
        'Acesse seu painel financeiro instantaneamente com a digital ou reconhecimento facial do seu celular, além do código de 6 dígitos.',
    },
    {
      icon: <Cloud className="w-5 h-5 text-sky-600" />,
      bg: 'bg-sky-50 border-sky-200 text-sky-700',
      title: 'Banco de Dados em Nuvem (Google Firestore)',
      badge: 'Sincronizado',
      badgeColor: 'bg-sky-600 text-white',
      description:
        'Seus dados financeiros sincronizados em tempo real no Google Cloud com suporte offline-first, sem risco de perder suas contas.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 text-left">
      <div className="w-full max-w-lg bg-white rounded-[32px] shadow-2xl border border-purple-100 overflow-hidden relative flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Header with gradient and celebratory banner */}
        <div className="bg-gradient-to-r from-[#581edb] via-[#6332ec] to-[#7942f7] p-6 text-white relative shrink-0">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-black text-white border border-white/25">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin duration-3000" />
              Atualização Recente • Versão 2.4
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
            Novidades no Contas em Dia! 🎉
          </h2>
          <p className="text-xs sm:text-sm text-purple-100 mt-1 leading-relaxed">
            Acabamos de liberar melhorias incríveis para deixar seu controle financeiro ainda mais rápido, privado e seguro.
          </p>
        </div>

        {/* Scrollable list of new updates */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-3.5 divide-y divide-slate-100/80">
          {newFeatures.map((feat, idx) => (
            <div key={idx} className={`pt-3.5 first:pt-0 flex items-start gap-3.5`}>
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs mt-0.5 ${feat.bg}`}
              >
                {feat.icon}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h4 className="text-sm font-black text-slate-900 leading-tight">
                    {feat.title}
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${feat.badgeColor}`}
                  >
                    {feat.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {feat.description}
                </p>
                {feat.action}
              </div>
            </div>
          ))}
        </div>

        {/* Footer with primary call to action */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 hidden sm:flex">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-[11px] font-medium">Este aviso não será mostrado novamente.</span>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full sm:w-auto ml-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#581edb] to-[#6c28f0] hover:from-[#4d16c9] hover:to-[#5e1fe4] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 active:scale-95 transition-all cursor-pointer"
          >
            <span>Entendido! Explorar o App</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
