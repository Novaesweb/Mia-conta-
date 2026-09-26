import React from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Expense } from '../types';
import { formatBRL, isOverdue } from '../lib/constants';

interface IndicatorsCardsProps {
  expenses: Expense[];
  monthlyIncome?: number;
  onUpdateIncome?: (newIncome: number) => void;
}

export const IndicatorsCards: React.FC<IndicatorsCardsProps> = ({
  expenses,
}) => {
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

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-2.5">
      {/* 1. Total de Despesas */}
      <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-0.5">
          <span className="font-medium text-slate-300">Total Despesas</span>
          <div className="w-5 h-5 rounded-md bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Wallet className="w-3 h-3" />
          </div>
        </div>
        <div className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
          {formatBRL(totalExpenses)}
        </div>
        <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
          <span>{totalCount} {totalCount === 1 ? 'conta' : 'contas'}</span>
          <span className="text-slate-500 font-medium">100% mês</span>
        </div>
      </div>

      {/* 2. Já Pago */}
      <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-emerald-500/20 shadow-sm relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-0.5">
          <span className="font-medium text-emerald-400">Já Pago</span>
          <div className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-3 h-3" />
          </div>
        </div>
        <div className="text-sm sm:text-base font-bold text-emerald-400 tracking-tight truncate">
          {formatBRL(paidTotal)}
        </div>
        {/* Progress bar */}
        <div className="mt-1 space-y-0.5">
          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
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
      <div className="p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-amber-500/20 shadow-sm relative overflow-hidden group hover:border-amber-500/30 transition-colors">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-0.5">
          <span className="font-medium text-amber-400">Pendente</span>
          <div className="w-5 h-5 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Clock className="w-3 h-3" />
          </div>
        </div>
        <div className="text-sm sm:text-base font-bold text-amber-300 tracking-tight truncate">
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
        className={`p-2.5 sm:p-3 rounded-xl shadow-sm relative overflow-hidden transition-colors border ${
          overdueCount > 0
            ? 'bg-rose-950/20 border-rose-500/40 text-rose-300'
            : 'bg-slate-900/90 border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex items-center justify-between text-xs mb-0.5">
          <span className={`font-medium ${overdueCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            Contas Vencidas
          </span>
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center ${
              overdueCount > 0 ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-slate-800 text-slate-500'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
          </div>
        </div>
        <div
          className={`text-sm sm:text-base font-bold tracking-tight truncate ${
            overdueCount > 0 ? 'text-rose-400' : 'text-slate-200'
          }`}
        >
          {formatBRL(overdueTotal)}
        </div>
        <div className="text-[11px] mt-1 flex items-center justify-between">
          <span className={overdueCount > 0 ? 'text-rose-300 font-semibold' : 'text-slate-500'}>
            {overdueCount > 0 ? `${overdueCount} em atraso!` : 'Em dia'}
          </span>
          <span className="text-[10px] text-slate-500">{overdueCount > 0 ? 'Atenção' : 'OK'}</span>
        </div>
      </div>
    </div>
  );
};
