import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { BarChart3, PieChart as PieIcon, TrendingUp, AlertCircle } from 'lucide-react';
import { Expense } from '../types';
import { formatBRL, CATEGORY_COLORS } from '../lib/constants';

interface ReportsViewProps {
  expenses: Expense[];
  currentMonthKey: string;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ expenses, currentMonthKey }) => {
  const currentMonthExpenses = expenses.filter((e) => e.monthKey === currentMonthKey);
  const totalAmount = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Group by category
  const categoryTotals: Record<string, number> = {};
  for (const exp of currentMonthExpenses) {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
  }

  const categoryData = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      name: category,
      value: amount,
      color: CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS]?.hex || '#94a3b8',
      percentage: totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  // Top 5 largest expenses
  const topExpenses = [...currentMonthExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5);

  // Group by payment method
  const methodTotals: Record<string, number> = {};
  for (const exp of currentMonthExpenses) {
    methodTotals[exp.paymentMethod] = (methodTotals[exp.paymentMethod] || 0) + exp.amount;
  }
  const methodData = Object.entries(methodTotals)
    .map(([method, amount]) => ({
      name: method,
      value: amount,
      percentage: totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  if (currentMonthExpenses.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
        <BarChart3 className="w-8 h-8 text-slate-500 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-300">Sem dados para o mês selecionado</h4>
        <p className="text-xs text-slate-500">Cadastre despesas para visualizar os relatórios e gráficos analíticos.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Category Bar Chart */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-400" />
              <span>Gastos por Categoria</span>
            </h4>
            <span className="text-xs text-slate-400">Total: {formatBRL(totalAmount)}</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  tickFormatter={(val) => `R$${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}`}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={11}
                  width={90}
                />
                <Tooltip
                  formatter={(val: any) => [formatBRL(Number(val)), 'Valor']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution Donut & Ranking */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-400" />
              <span>Participação Percentual</span>
            </h4>
            <span className="text-xs text-slate-400">{categoryData.length} categorias</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`donut-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [formatBRL(Number(val)), 'Total']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#fff',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Category breakdown table */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-slate-300 truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-white">{cat.percentage}%</span>
                    <span className="text-slate-400 text-[11px]">{formatBRL(cat.value)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom details: Top 5 and Payment Methods */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top 5 Maior Despesas */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-2.5">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>Maiores Despesas do Mês</span>
          </h4>

          <div className="divide-y divide-slate-800">
            {topExpenses.map((exp, idx) => (
              <div key={exp.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="text-slate-200 font-medium truncate block">{exp.description}</span>
                    <span className="text-[10px] text-slate-500">{exp.category} • {exp.paymentMethod}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-white">{formatBRL(exp.amount)}</span>
                  <span
                    className={`block text-[10px] ${
                      exp.status === 'paid' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {exp.status === 'paid' ? 'Pago' : 'Pendente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Methods breakdown */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-2.5">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <span>Formas de Pagamento</span>
          </h4>

          <div className="space-y-2.5 pt-1">
            {methodData.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">{formatBRL(item.value)}</span>
                    <span className="font-bold text-indigo-400">{item.percentage}%</span>
                  </div>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full rounded-full"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
