import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  AlertTriangle,
  PiggyBank,
  Edit2,
  Check,
  X,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Expense } from '../types';
import { formatBRL, isOverdue } from '../lib/constants';

interface IndicatorsCardsProps {
  expenses: Expense[];
  monthlyIncome: number;
  onUpdateIncome: (newIncome: number) => void;
}

export const IndicatorsCards: React.FC<IndicatorsCardsProps> = ({
  expenses,
  monthlyIncome,
  onUpdateIncome,
}) => {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [tempIncome, setTempIncome] = useState(String(monthlyIncome));

  // Calculations
  const totalCount = expenses.length;
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);

  const paidExpenses = expenses.filter((e) => e.status === 'paid');
  const paidTotal = paidExpenses.reduce((sum, item) => sum + item.amount, 0);
  const paidCount = paidExpenses.length;
  const paidPercentage = totalExpenses > 0 ? Math.round((paidTotal / totalExpenses) * 100) : 0;

  const pendingExpenses = expenses.filter((e) => e.status === 'pending');
  const pendingTotal = pendingExpenses.reduce((sum, item) => sum + item.amount, 0);
  const pendingCount = pendingExpenses.length;

  const overdueExpenses = expenses.filter((e) => isOverdue(e.dueDate, e.status));
  const overdueTotal = overdueExpenses.reduce((sum, item) => sum + item.amount, 0);
  const overdueCount = overdueExpenses.length;

  // Saldo Livre Previsto = Renda Líquida - Total de Despesas do Mês
  const freeBalance = monthlyIncome - totalExpenses;
  const freeBalancePercentage = monthlyIncome > 0 ? Math.round((freeBalance / monthlyIncome) * 100) : 0;

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(tempIncome.replace(',', '.'));
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateIncome(parsed);
      setIsEditingIncome(false);
    }
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
      {/* 1. Total de Despesas */}
      <div className="col-span-1 p-3 sm:p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <span className="font-medium text-slate-300">Total Despesas</span>
          <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Wallet className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
          {formatBRL(totalExpenses)}
        </div>
        <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
          <span>{totalCount} {totalCount === 1 ? 'conta' : 'contas'}</span>
          <span className="text-slate-500">100% mês</span>
        </div>
      </div>

      {/* 2. Já Pago */}
      <div className="col-span-1 p-3 sm:p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/20 shadow-sm relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <span className="font-medium text-emerald-400">Já Pago</span>
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-base sm:text-lg font-bold text-emerald-400 tracking-tight truncate">
          {formatBRL(paidTotal)}
        </div>
        {/* Progress bar */}
        <div className="mt-1 space-y-1">
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{paidCount} quitada{paidCount !== 1 ? 's' : ''}</span>
            <span className="text-emerald-400 font-semibold">{paidPercentage}%</span>
          </div>
        </div>
      </div>

      {/* 3. Pendente a Pagar */}
      <div className="col-span-1 p-3 sm:p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/20 shadow-sm relative overflow-hidden group hover:border-amber-500/30 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <span className="font-medium text-amber-400">Pendente</span>
          <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Clock className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-base sm:text-lg font-bold text-amber-300 tracking-tight truncate">
          {formatBRL(pendingTotal)}
        </div>
        <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
          <span>{pendingCount} restante{pendingCount !== 1 ? 's' : ''}</span>
          <span className="text-amber-400/90 font-medium">
            {totalExpenses > 0 ? `${100 - paidPercentage}%` : '0%'}
          </span>
        </div>
      </div>

      {/* 4. Contas Vencidas */}
      <div
        className={`col-span-1 p-3 sm:p-3.5 rounded-xl shadow-sm relative overflow-hidden transition-colors border ${
          overdueCount > 0
            ? 'bg-rose-950/20 border-rose-500/40 text-rose-300'
            : 'bg-slate-900/90 border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex items-center justify-between text-xs mb-1">
          <span className={`font-medium ${overdueCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            Contas Vencidas
          </span>
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center ${
              overdueCount > 0 ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-slate-800 text-slate-500'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
          </div>
        </div>
        <div
          className={`text-base sm:text-lg font-bold tracking-tight truncate ${
            overdueCount > 0 ? 'text-rose-400' : 'text-slate-200'
          }`}
        >
          {formatBRL(overdueTotal)}
        </div>
        <div className="text-[11px] mt-1 flex items-center justify-between">
          <span className={overdueCount > 0 ? 'text-rose-300 font-semibold' : 'text-slate-500'}>
            {overdueCount > 0 ? `${overdueCount} em atraso!` : 'Nenhuma conta em atraso'}
          </span>
        </div>
      </div>

      {/* 5. Saldo Livre Previsto */}
      <div className="col-span-2 lg:col-span-1 p-3 sm:p-3.5 rounded-xl bg-slate-900/90 border border-indigo-500/25 shadow-sm relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <div className="flex items-center gap-1 font-medium text-indigo-300">
            <span>Saldo Livre Previsto</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTempIncome(String(monthlyIncome));
              setIsEditingIncome(!isEditingIncome);
            }}
            title="Alterar renda mensal"
            className="p-1 rounded text-slate-400 hover:text-indigo-300 hover:bg-slate-800 transition-colors"
          >
            <Edit2 className="w-3 h-3" />
          </button>
        </div>

        {isEditingIncome ? (
          <form onSubmit={handleSaveIncome} className="flex items-center gap-1 my-0.5">
            <span className="text-xs text-slate-400">R$</span>
            <input
              type="number"
              step="50"
              value={tempIncome}
              onChange={(e) => setTempIncome(e.target.value)}
              className="w-24 bg-slate-800 border border-indigo-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="p-1 rounded bg-indigo-600 text-white hover:bg-indigo-500"
              title="Salvar"
            >
              <Check className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditingIncome(false)}
              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
              title="Cancelar"
            >
              <X className="w-3 h-3" />
            </button>
          </form>
        ) : (
          <div
            className={`text-base sm:text-lg font-bold tracking-tight truncate ${
              freeBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatBRL(freeBalance)}
          </div>
        )}

        <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
          <span className="truncate">Renda: {formatBRL(monthlyIncome)}</span>
          <span
            className={`font-semibold shrink-0 ${
              freeBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {freeBalancePercentage}%
          </span>
        </div>
      </div>
    </div>
  );
};
