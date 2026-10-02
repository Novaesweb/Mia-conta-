import React from 'react';
import { Home, ListOrdered, Calendar, Settings as SettingsIcon, Plus } from 'lucide-react';

interface FintechBottomNavProps {
  activeTab: 'overview' | 'calendar';
  onTabChange: (tab: 'overview' | 'calendar') => void;
  onOpenNewModal: () => void;
  onOpenSettings: () => void;
}

export const FintechBottomNav: React.FC<FintechBottomNavProps> = ({
  activeTab,
  onTabChange,
  onOpenNewModal,
  onOpenSettings,
}) => {
  return (
    <>
      {/* Floating Action Button (FAB) - Matching Screenshot bottom-right purple circle (+) */}
      <button
        type="button"
        onClick={onOpenNewModal}
        className="fixed bottom-24 right-5 sm:right-8 z-40 w-14 h-14 rounded-full bg-[#6332ec] hover:bg-[#5225d3] text-white shadow-xl shadow-purple-600/40 flex items-center justify-center active:scale-90 transition-all cursor-pointer group"
        title="Cadastrar Nova Conta"
      >
        <Plus className="w-7 h-7 stroke-[2.5] group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* Bottom Navigation Bar (Início, Análises/Calendário, Config) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-100 px-6 py-2 sm:py-3 shadow-2xl flex items-center justify-around max-w-md sm:max-w-xl md:max-w-2xl mx-auto">
        {/* 1. Início */}
        <button
          type="button"
          onClick={() => onTabChange('overview')}
          className={`flex flex-col items-center gap-1 transition-all ${
            activeTab === 'overview'
              ? 'text-[#6332ec]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div
            className={`px-5 py-1.5 rounded-full transition-all ${
              activeTab === 'overview'
                ? 'bg-purple-100/90 text-[#6332ec]'
                : 'text-slate-400'
            }`}
          >
            <Home className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-bold">Início</span>
        </button>

        {/* 2. Análises / Calendário */}
        <button
          type="button"
          onClick={() => onTabChange('calendar')}
          className={`flex flex-col items-center gap-1 transition-all ${
            activeTab === 'calendar'
              ? 'text-[#6332ec]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div
            className={`px-5 py-1.5 rounded-full transition-all ${
              activeTab === 'calendar'
                ? 'bg-purple-100/90 text-[#6332ec]'
                : 'text-slate-400'
            }`}
          >
            <Calendar className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-bold">Calendário</span>
        </button>

        {/* 3. Config */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-all"
        >
          <div className="px-5 py-1.5 rounded-full">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-bold">Config</span>
        </button>
      </nav>
    </>
  );
};
