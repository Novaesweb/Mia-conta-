import React, { useState } from 'react';
import {
  Repeat,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  Power,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { RecurringTemplate } from '../types';
import { formatBRL, CATEGORY_COLORS } from '../lib/constants';

interface RecurringPanelProps {
  templates: RecurringTemplate[];
  onToggleActive: (id: string) => void;
  onDeleteTemplate: (id: string) => void;
  onOpenNewModal: () => void;
  onSyncForMonth: () => void;
}

export const RecurringPanel: React.FC<RecurringPanelProps> = ({
  templates,
  onToggleActive,
  onDeleteTemplate,
  onOpenNewModal,
  onSyncForMonth,
}) => {
  const activeTemplates = templates.filter((t) => t.active);
  const totalMonthlyFixed = activeTemplates.reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-4">
      {/* Header and Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl shadow-sm">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Repeat className="w-4 h-4 text-purple-400" />
            <span>Contas Fixas & Recorrentes</span>
          </h3>
          <p className="text-xs text-slate-400">
            Despesas que se repetem todo mês (aluguel, condomínio, internet, assinaturas)
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={onSyncForMonth}
            className="px-2.5 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors active:scale-95"
            title="Gera automaticamente no mês atual caso ainda não tenham sido inseridas"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sincronizar no Mês</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewModal}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Conta Fixa</span>
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="p-3 sm:p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 flex items-center justify-between">
        <div>
          <span className="text-xs text-purple-300 font-medium">Custo Fixo Mensal Comprometido</span>
          <div className="text-lg font-bold text-purple-200">{formatBRL(totalMonthlyFixed)}</div>
          <span className="text-[11px] text-purple-400/80">
            {activeTemplates.length} de {templates.length} contas fixas ativas
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
          <Repeat className="w-5 h-5" />
        </div>
      </div>

      {/* List */}
      {templates.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-300">Nenhuma conta fixa cadastrada</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Cadastre suas despesas mensais como água, luz, aluguel ou streaming para gerá-las automaticamente a cada mês.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar Conta Fixa</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {templates.map((template) => {
            const catColor = CATEGORY_COLORS[template.category] || CATEGORY_COLORS['Outros'];
            return (
              <div
                key={template.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  template.active
                    ? 'bg-slate-900/90 border-slate-800 shadow-sm'
                    : 'bg-slate-900/40 border-slate-800/60 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">{template.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${catColor.badge} border ${catColor.border}`}
                      >
                        {template.category}
                      </span>
                    </div>
                  </div>

                  {/* Toggle Active Switch */}
                  <button
                    type="button"
                    onClick={() => onToggleActive(template.id)}
                    className={`p-1.5 rounded-lg text-xs transition-colors flex items-center gap-1 ${
                      template.active
                        ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                        : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                    }`}
                    title={template.active ? 'Desativar recorrência' : 'Ativar recorrência'}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Valor Mensal</span>
                    <span className="font-bold text-white text-sm">{formatBRL(template.amount)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[11px]">Vencimento</span>
                    <span className="font-medium text-slate-300">Todo dia {template.dueDay}</span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1 text-[11px]">
                    <CreditCard className="w-3 h-3 text-slate-500" />
                    {template.paymentMethod}
                  </span>

                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(template.id)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Excluir conta fixa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
