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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Total de Despesas do Mês */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-md relative overflow-hidden group hover:border-indigo-500/50 transition-all">
        <div className="flex items-center justify-between text-slate-400 mb-1.5">
          <span className="text-xs sm:text-sm font-bold tracking-wide uppercase text-slate-300">Total de Despesas</span>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shadow-inner">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-white tracking-tight truncate my-1">
          {formatBRL(totalExpenses)}
        </div>
        <div className="text-xs sm:text-sm text-slate-400 mt-2 flex items-center justify-between pt-1 border-t border-slate-800/80">
          <span className="font-semibold text-slate-300">{totalCount} {totalCount === 1 ? 'dívida / conta' : 'dívidas / contas'}</span>
          <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded-md">Destaque do Mês</span>
        </div>
      </div>

      {/* 2. Total Já Pago */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/95 border border-emerald-500/30 shadow-md relative overflow-hidden group hover:border-emerald-500/50 transition-all">
        <div className="flex items-center justify-between text-slate-400 mb-1.5">
          <span className="text-xs sm:text-sm font-bold tracking-wide uppercase text-emerald-400">Total Já Pago</span>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shadow-inner">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight truncate my-1">
          {formatBRL(paidTotal)}
        </div>
        {/* Progress bar */}
        <div className="mt-2 space-y-1.5 pt-1 border-t border-slate-800/80">
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-medium">{paidCount} quitada{paidCount !== 1 ? 's' : ''}</span>
            <span className="text-emerald-400 font-extrabold">{paidPercentage}% concluído</span>
          </div>
        </div>
      </div>

      {/* 3. Pendente a Pagar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/95 border border-amber-500/30 shadow-md relative overflow-hidden group hover:border-amber-500/50 transition-all">
        <div className="flex items-center justify-between text-slate-400 mb-1.5">
          <span className="text-xs sm:text-sm font-bold tracking-wide uppercase text-amber-400">Pendente a Pagar</span>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shadow-inner">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-amber-300 tracking-tight truncate my-1">
          {formatBRL(pendingTotal)}
        </div>
        <div className="text-xs sm:text-sm text-slate-400 mt-2 flex items-center justify-between pt-1 border-t border-slate-800/80">
          <span className="font-semibold text-slate-300">{pendingCount} restante{pendingCount !== 1 ? 's' : ''}</span>
          <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md">
            {totalExpenses > 0 ? `${100 - paidPercentage}% a pagar` : '0%'}
          </span>
        </div>
      </div>

      {/* 4. Contas Vencidas */}
      <div
        className={`p-4 sm:p-5 rounded-2xl shadow-md relative overflow-hidden transition-all border ${
          overdueCount > 0
            ? 'bg-rose-950/20 border-rose-500/50 text-rose-300 hover:border-rose-500/80'
            : 'bg-slate-900/95 border-slate-800 text-slate-400 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span className={`text-xs sm:text-sm font-bold tracking-wide uppercase ${overdueCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            Contas Vencidas
          </span>
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-inner ${
              overdueCount > 0 ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-slate-800 text-slate-500'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div
          className={`text-2xl sm:text-3xl font-black tracking-tight truncate my-1 ${
            overdueCount > 0 ? 'text-rose-400' : 'text-slate-200'
          }`}
        >
          {formatBRL(overdueTotal)}
        </div>
        <div className="text-xs sm:text-sm mt-2 flex items-center justify-between pt-1 border-t border-slate-800/80">
          <span className={overdueCount > 0 ? 'text-rose-300 font-bold' : 'text-slate-400'}>
            {overdueCount > 0 ? `${overdueCount} em atraso!` : 'Nenhum atraso'}
          </span>
          <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${overdueCount > 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
            {overdueCount > 0 ? 'Atenção' : '100% Em Dia'}
          </span>
        </div>
      </div>
    </div>
  );
};
