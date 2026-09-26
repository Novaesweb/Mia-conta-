import React, { useState } from 'react';
import { X, KeyRound, Check, AlertCircle } from 'lucide-react';
import { changeStoredPin } from '../lib/pinAuth';
import toast from 'react-hot-toast';

interface ChangePinModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePinModal: React.FC<ChangePinModalProps> = ({ isOpen, onClose }) => {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (currentPin.length !== 6 || !/^\d{6}$/.test(currentPin)) {
      setError('O código atual deve ter 6 dígitos.');
      return;
    }

    if (newPin.length !== 6 || !/^\d{6}$/.test(newPin)) {
      setError('O novo código deve ter exatamente 6 dígitos numéricos.');
      return;
    }

    if (newPin !== confirmNewPin) {
      setError('A confirmação do novo código não coincide.');
      return;
    }

    try {
      const success = await changeStoredPin(currentPin, newPin);
      if (success) {
        toast.success('Código de 6 dígitos alterado com sucesso!', { icon: '🔑' });
        setCurrentPin('');
        setNewPin('');
        setConfirmNewPin('');
        onClose();
      } else {
        setError('Código atual incorreto. Verifique e tente novamente.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao alterar código';
      setError(msg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Alterar Código de 6 Dígitos</h3>
              <p className="text-[11px] text-slate-400">Proteção de acesso do aplicativo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs sm:text-sm">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-medium mb-1">
              Código Atual (6 dígitos)
            </label>
            <input
              type="password"
              maxLength={6}
              inputMode="numeric"
              required
              placeholder="••••••"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white tracking-widest text-center text-lg focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">
              Novo Código (6 dígitos)
            </label>
            <input
              type="password"
              maxLength={6}
              inputMode="numeric"
              required
              placeholder="••••••"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white tracking-widest text-center text-lg focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">
              Confirmar Novo Código
            </label>
            <input
              type="password"
              maxLength={6}
              inputMode="numeric"
              required
              placeholder="••••••"
              value={confirmNewPin}
              onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white tracking-widest text-center text-lg focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              Salvar Novo Código
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
