import React, { useState } from 'react';
import {
  X,
  Info,
  Lightbulb,
  BookOpen,
  ShieldCheck,
  Cloud,
  Bell,
  RefreshCw,
  Fingerprint,
  Sparkles,
  CheckCircle2,
  Smartphone,
  Wallet,
  CalendarClock,
  PiggyBank,
} from 'lucide-react';
import appLogoImg from '../assets/app-logo.png';
import { APP_VERSION, APP_VERSION_CODE, GITHUB_REPO } from '../lib/appVersion';
import { isAndroidNativeApp } from '../lib/appUpdater';

interface AppInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenUpdates?: () => void;
}

type InfoTab = 'sobre' | 'dicas' | 'guia';

export const AppInfoModal: React.FC<AppInfoModalProps> = ({
  isOpen,
  onClose,
  onOpenUpdates,
}) => {
  const [activeTab, setActiveTab] = useState<InfoTab>('sobre');
  const isNative = isAndroidNativeApp();

  if (!isOpen) return null;

  const features = [
    {
      icon: <Cloud className="w-4 h-4 text-emerald-400" />,
      title: 'Sincronização em Nuvem',
      desc: 'Seus lançamentos ficam salvos automaticamente no Firebase com segurança.',
    },
    {
      icon: <Fingerprint className="w-4 h-4 text-purple-400" />,
      title: 'PIN 6 Dígitos + Biometria',
      desc: 'Acesso rápido e protegido por senha numérica ou digital do celular.',
    },
    {
      icon: <Bell className="w-4 h-4 text-amber-400" />,
      title: 'Alertas Inteligentes',
      desc: 'Notificações nativas 3 dias antes do vencimento e resumo diário.',
    },
    {
      icon: <RefreshCw className="w-4 h-4 text-sky-400" />,
      title: 'Atualização Direta',
      desc: 'Verifique e baixe novas versões do app direto nas Configurações.',
    },
  ];

  const tips = [
    {
      icon: <PiggyBank className="w-4 h-4 text-emerald-400" />,
      badge: 'Regra 50 / 30 / 20',
      title: 'Divida sua renda com equilíbrio',
      text: 'Reserve cerca de 50% para contas essenciais (moradia, luz, mercado), 30% para desejos e lazer, e 20% para reserva de emergência ou quitar dívidas.',
    },
    {
      icon: <CalendarClock className="w-4 h-4 text-amber-400" />,
      badge: 'Zero Juros',
      title: 'Pague antes do vencimento',
      text: 'Ative as notificações nas Configurações para ser lembrado 3 dias antes de cada conta vencer e evitar multas desnecessárias.',
    },
    {
      icon: <Wallet className="w-4 h-4 text-purple-400" />,
      badge: 'Parcelamentos',
      title: 'Acompanhe o peso das parcelas',
      text: 'Antes de parcelar uma compra nova, olhe a aba Análises para ver quanto da sua renda já está comprometida nos próximos meses.',
    },
    {
      icon: <ShieldCheck className="w-4 h-4 text-sky-400" />,
      badge: 'Privacidade',
      title: 'Use o Modo Olhinho em público',
      text: 'Toque no ícone de olho no topo do app para ocultar instantaneamente todos os valores quando estiver perto de outras pessoas.',
    },
  ];

  const guideSteps = [
    {
      step: '1',
      title: 'Cadastrar despesas e parcelamentos',
      text: 'Toque no botão roxo "+" na barra inferior para lançar uma conta avulsa, compra parcelada (dividida automaticamente mês a mês) ou conta fixa recorrente.',
    },
    {
      step: '2',
      title: 'Marcar como pago ou editar',
      text: 'Toque em qualquer conta da lista para marcar como paga, alterar valor, mudar vencimento ou ajustar todas as parcelas futuras de uma só vez.',
    },
    {
      step: '3',
      title: 'Fazer backup de segurança',
      text: 'Em Configurações → Backup e Dados, você pode exportar seus dados em arquivo JSON ou restaurar quando precisar.',
    },
    {
      step: '4',
      title: 'Atualizar o aplicativo sem perder dados',
      text: 'Em Configurações → Atualização do Aplicativo, toque em "Verificar Atualizações". Quando houver versão nova, basta baixar e instalar por cima do app atual.',
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Purple Brand Header */}
        <div className="relative bg-gradient-to-br from-[#4c1d95] via-[#6332ec] to-[#7c3aed] p-4 pb-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            aria-label="Fechar informações"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-lg shadow-black/30 border-2 border-white/25 shrink-0 bg-[#4c1d95]">
              <img
                src={appLogoImg}
                alt="Contas em Dia"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black tracking-tight">Contas em Dia</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-extrabold">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-[11px] text-purple-100 mt-0.5 leading-snug">
                Controle inteligente de despesas, parcelas e contas fixas.
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-white/15 font-semibold">
                  <Smartphone className="w-3 h-3" />
                  {isNative ? 'App Android Nativo' : 'Versão Mobile'}
                </span>
                <span className="text-[10px] text-purple-200 font-mono">
                  Build #{APP_VERSION_CODE}
                </span>
              </div>
            </div>
          </div>

          {/* Internal Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mt-4 bg-black/20 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('sobre')}
              className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'sobre'
                  ? 'bg-white text-[#5b21b6] shadow-sm'
                  : 'text-purple-100 hover:bg-white/10'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Sobre</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dicas')}
              className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'dicas'
                  ? 'bg-white text-[#5b21b6] shadow-sm'
                  : 'text-purple-100 hover:bg-white/10'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Dicas</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guia')}
              className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'guia'
                  ? 'bg-white text-[#5b21b6] shadow-sm'
                  : 'text-purple-100 hover:bg-white/10'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Guia</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto no-scrollbar space-y-3 text-xs flex-1">
          {activeTab === 'sobre' && (
            <>
              <div className="grid grid-cols-1 gap-2">
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-start gap-3"
                  >
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 shrink-0">
                      {feat.icon}
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-xs">{feat.title}</h3>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/30 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Desenvolvido por</span>
                  <span className="text-white font-bold">Novaesweb</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Repositório de atualizações</span>
                  <span className="text-indigo-300 font-mono text-[10px]">{GITHUB_REPO}</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Status do sistema</span>
                  <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Operacional
                  </span>
                </div>
              </div>

              {onOpenUpdates && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpdates();
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#581edb] to-[#7c3aed] hover:from-[#4c1d95] hover:to-[#6d28d9] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Ir para Atualização do Aplicativo</span>
                </button>
              )}
            </>
          )}

          {activeTab === 'dicas' && (
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/30 flex items-center gap-2 text-purple-200 text-[11px]">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Pequenos hábitos mensais fazem toda diferença para manter suas contas sempre no azul.</span>
              </div>
              {tips.map((tip, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-white font-bold text-xs">
                      {tip.icon}
                      <span>{tip.title}</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 text-purple-300 border border-purple-500/30 font-bold shrink-0">
                      {tip.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{tip.text}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'guia' && (
            <div className="space-y-2.5">
              {guideSteps.map((item) => (
                <div
                  key={item.step}
                  className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-[#6332ec] text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-xs">{item.title}</h3>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
