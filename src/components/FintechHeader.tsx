import React, { useState, useRef, useEffect } from 'react';
import {
  MoreHorizontal,
  Bell,
  Lock,
  Download,
  ShieldCheck,
  Settings as SettingsIcon,
  CloudCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { AuthSession } from '../types';
import appLogoImg from '../assets/app-logo.png';

interface FintechHeaderProps {
  currentAuthUser?: AuthSession['user'] | null;
  isAdmin: boolean;
  activeTab: 'overview' | 'calendar';
  onTabChange: (tab: 'overview' | 'calendar') => void;
  pendingRequestsCount: number;
  dueRemindersCount: number;
  isFirebaseConnected: boolean;
  isPWAInstalled: boolean;
  hideValues?: boolean;
  onToggleHideValues?: () => void;
  onOpenReminders: () => void;
  onOpenApprovals: () => void;
  onOpenSettings: () => void;
  onOpenInstallModal: () => void;
  onLockApp: () => void;
}

export const FintechHeader: React.FC<FintechHeaderProps> = ({
  currentAuthUser,
  isAdmin,
  activeTab,
  onTabChange,
  pendingRequestsCount,
  dueRemindersCount,
  isFirebaseConnected,
  isPWAInstalled,
  hideValues = false,
  onToggleHideValues,
  onOpenReminders,
  onOpenApprovals,
  onOpenSettings,
  onOpenInstallModal,
  onLockApp,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  const userName = currentAuthUser?.name ? currentAuthUser.name.split(' ')[0] : 'Lucas';

  return (
    <header className="w-full bg-[#f6f7fb] pt-3 pb-1 z-30">
      <div className="flex items-center justify-between px-1 mb-4">
        {/* Left: Brand Icon & Greeting (Matching Screenshot) */}
        <div className="flex items-center gap-3">
          {/* Official 3D App Icon Squircle */}
          <div className="w-11 h-11 rounded-2xl overflow-hidden shadow-md shadow-purple-600/25 shrink-0 border border-purple-200/60 bg-[#1d0356]">
            <img
              src={appLogoImg}
              alt="Contas em Dia Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/pwa-192x192.png';
              }}
            />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-medium text-slate-400 block leading-tight">
                Olá,
              </span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r from-amber-500/20 to-purple-500/20 text-[#581edb] border border-purple-200 shadow-2xs">
                  👑 Admin
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {userName}
            </h1>
          </div>
        </div>

        {/* Right: Eye (Hide/Show values), Notification Bell & Options Button (•••) */}
        <div className="flex items-center gap-2">
          {/* Eye Hide/Show Button */}
          {onToggleHideValues && (
            <button
              type="button"
              onClick={onToggleHideValues}
              className={`w-10 h-10 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                hideValues
                  ? 'bg-purple-100/80 border-purple-300 text-[#6332ec] ring-2 ring-purple-400/20'
                  : 'bg-white border-slate-200/80 text-slate-600 hover:text-[#6332ec] hover:border-purple-300'
              }`}
              title={hideValues ? 'Mostrar valores das contas' : 'Ocultar valores das contas'}
            >
              {hideValues ? <EyeOff className="w-5 h-5 text-[#6332ec]" /> : <Eye className="w-5 h-5" />}
            </button>
          )}

          {/* Lembretes Bell Button */}
          <button
            type="button"
            onClick={onOpenReminders}
            className="relative w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-slate-600 hover:text-[#6332ec] hover:border-purple-300 transition-colors active:scale-95"
            title="Lembretes de Vencimento"
          >
            <Bell className="w-5 h-5" />
            {dueRemindersCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-md animate-pulse">
                {dueRemindersCount}
              </span>
            )}
          </button>

          {/* Options Button (•••) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="w-10 h-10 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors active:scale-95 shadow-sm"
              title="Menu de Opções"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95">
                {/* Firebase Connection Status */}
                <div className="px-3.5 py-2 border-b border-slate-100 flex items-center gap-2 text-xs">
                  <span className={`w-2 h-2 rounded-full ${isFirebaseConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  <span className="font-semibold text-slate-700">
                    {isFirebaseConnected ? 'Firebase Sincronizado' : 'Conectando à nuvem...'}
                  </span>
                </div>

                {/* Admin Approvals */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenApprovals();
                    }}
                    className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-[#6332ec] flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-purple-600" />
                      <span>Painel de Aprovações</span>
                    </div>
                    {pendingRequestsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                        {pendingRequestsCount}
                      </span>
                    )}
                  </button>
                )}

                {/* Install App */}
                {!isPWAInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenInstallModal();
                    }}
                    className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-[#6332ec] flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>Instalar no Celular</span>
                  </button>
                )}

                {/* Settings */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-purple-50 hover:text-[#6332ec] flex items-center gap-2 transition-colors"
                >
                  <SettingsIcon className="w-4 h-4 text-slate-500" />
                  <span>Configurações & Backup</span>
                </button>

                {/* Lock App */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onLockApp();
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors border-t border-slate-100"
                >
                  <Lock className="w-4 h-4 text-rose-500" />
                  <span>Bloquear Aplicativo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
