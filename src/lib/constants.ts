import { ExpenseCategory, PaymentMethod } from '../types';

export const IMPACT_AND_MOTIVATIONAL_PHRASES: Array<{ text: string; type: 'impact' | 'motivational' }> = [
  // Frases de Impacto (Estilo Empresa Grande)
  { text: 'Alta performance começa com controle total.', type: 'impact' },
  { text: 'Excelência operacional não é opção, é padrão.', type: 'impact' },
  { text: 'Dados certos geram decisões fortes.', type: 'impact' },
  { text: 'Eficiência é o que separa empresas comuns das líderes.', type: 'impact' },
  { text: 'Controle absoluto, operação imbatível.', type: 'impact' },
  { text: 'Grandes resultados nascem de processos bem feitos.', type: 'impact' },
  { text: 'Precisão é o coração da operação.', type: 'impact' },
  { text: 'Organização é vantagem competitiva.', type: 'impact' },
  { text: 'Performance se constrói todos os dias.', type: 'impact' },
  { text: 'Operações fortes constroem empresas fortes.', type: 'impact' },
  { text: 'Gestão inteligente gera crescimento constante.', type: 'impact' },
  { text: 'O detalhe que você controla hoje define seu resultado amanhã.', type: 'impact' },
  { text: 'Quem domina o processo domina o resultado.', type: 'impact' },
  { text: 'Disciplina operacional é crescimento sustentável.', type: 'impact' },
  { text: 'Controle é o primeiro passo para escalar.', type: 'impact' },

  // Frases Motivacionais (Forte e Direta)
  { text: 'Faça bem feito, faça com propósito.', type: 'motivational' },
  { text: 'Seu esforço de hoje constrói o resultado de amanhã.', type: 'motivational' },
  { text: 'Cada tarefa concluída é um passo para o sucesso.', type: 'motivational' },
  { text: 'Grandes resultados começam com pequenas ações.', type: 'motivational' },
  { text: 'Consistência vence talento.', type: 'motivational' },
  { text: 'Faça mais, faça melhor, todos os dias.', type: 'motivational' },
  { text: 'Você faz parte de algo grande.', type: 'motivational' },
  { text: 'O progresso vem de quem não para.', type: 'motivational' },
  { text: 'Quem se dedica, cresce.', type: 'motivational' },
  { text: 'Seu trabalho tem impacto real.', type: 'motivational' },
  { text: 'Evolua 1% todos os dias.', type: 'motivational' },
  { text: 'Compromisso gera resultado.', type: 'motivational' },
  { text: 'Determinação transforma rotina em conquista.', type: 'motivational' },
  { text: 'O sucesso é construído na prática.', type: 'motivational' },
  { text: 'Hoje melhor que ontem, amanhã melhor que hoje.', type: 'motivational' },
];

export const CATEGORIES: ExpenseCategory[] = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Lazer',
  'Saúde',
  'Educação',
  'Cartão de Crédito',
  'Serviços',
  'Investimentos',
  'Outros',
];

export const CATEGORY_COLORS: Record<ExpenseCategory, { bg: string; text: string; border: string; badge: string; hex: string }> = {
  Moradia: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', badge: 'bg-blue-500/20 text-blue-300', hex: '#3b82f6' },
  Alimentação: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', badge: 'bg-emerald-500/20 text-emerald-300', hex: '#10b981' },
  Transporte: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', badge: 'bg-amber-500/20 text-amber-300', hex: '#f59e0b' },
  Lazer: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30', badge: 'bg-purple-500/20 text-purple-300', hex: '#a855f7' },
  Saúde: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30', badge: 'bg-rose-500/20 text-rose-300', hex: '#f43f5e' },
  Educação: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30', badge: 'bg-cyan-500/20 text-cyan-300', hex: '#06b6d4' },
  'Cartão de Crédito': { bg: 'bg-violet-500/10', text: 'text-violet-400', border: 'border-violet-500/30', badge: 'bg-violet-500/20 text-violet-300', hex: '#8b5cf6' },
  Serviços: { bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/30', badge: 'bg-indigo-500/20 text-indigo-300', hex: '#6366f1' },
  Investimentos: { bg: 'bg-teal-500/10', text: 'text-teal-400', border: 'border-teal-500/30', badge: 'bg-teal-500/20 text-teal-300', hex: '#14b8a6' },
  Outros: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30', badge: 'bg-slate-500/20 text-slate-300', hex: '#94a3b8' },
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cartão de Crédito',
  'PIX',
  'Boleto',
  'Débito Automático',
  'Dinheiro',
  'Transferência',
  'Outro',
];

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function formatBRL(amount: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount || 0);
}

export function parseBRL(valueStr: string): number {
  const cleaned = valueStr.replace(/[^\d,-]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function formatISODateToBR(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function isOverdue(dueDateStr: string, status: string): boolean {
  if (status === 'paid') return false;
  if (!dueDateStr) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = dueDateStr.split('-').map(Number);
  const due = new Date(year, month - 1, day);
  due.setHours(0, 0, 0, 0);

  return due < today;
}

export function isDueToday(dueDateStr: string): boolean {
  if (!dueDateStr) return false;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return dueDateStr === todayStr;
}
