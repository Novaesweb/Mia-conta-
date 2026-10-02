import { ExpenseCategory, PaymentMethod } from '../types';

export const IMPACT_AND_MOTIVATIONAL_PHRASES: Array<{ text: string; type: 'impact' | 'motivational' | 'funny' }> = [
  // Frases Engraçadas & Realistas sobre Boletos e Finanças
  { text: 'Se chorar pagasse boleto, eu já tava milionário! 😭💸', type: 'funny' },
  { text: 'O boleto não pergunta se você tá bem, ele só vence. Paga logo! 😂', type: 'funny' },
  { text: 'Minha conta bancária e eu estamos num relacionamento sério: ela chora e eu pago! 💳', type: 'funny' },
  { text: 'O café esfria, a pizza acaba, mas o boleto... esse nunca falha! 🍕☕', type: 'funny' },
  { text: 'Eu trabalho não é por amor, é porque o boleto não aceita carinho! 😂💸', type: 'funny' },
  { text: 'Parcelou em 12x? Relaxa, daqui a um ano você termina de pagar! 📅🎉', type: 'funny' },
  { text: 'O dinheiro entra como lesma e sai como Usain Bolt! 🐌⚡', type: 'funny' },
  { text: 'Comprar na emoção, pagar na prestação e chorar na liquidação! 😅🛒', type: 'funny' },
  { text: 'Mais vale um boleto pago na mão do que dois juros voando! 🦅💸', type: 'funny' },
  { text: 'Cuidado com o "é baratinho": dez de R$ 20 viram duzentos num piscar de olhos! 👀⚡', type: 'funny' },
  { text: 'A fatura do cartão é a consequência das suas noites de coragem! 🦁🌙', type: 'funny' },
  { text: 'Se a vida te der limões, faça uma limonada e venda para pagar o PIX! 🍋🥤', type: 'funny' },
  { text: 'Menos ostentação no feed e mais saldo na conta corrente! 📸🤫', type: 'funny' },
  { text: 'O aplicativo tá de olho: mantenha a linha que o final do mês te recompensa! 👀📊', type: 'funny' },
  { text: 'A vida é curta demais para deixar boleto atrasar e pagar juros. Corre! 🏃💨', type: 'funny' },
  { text: 'Boleto não tira férias, mas você vai tirar quando organizar tudo! 🌴🌊', type: 'funny' },
  { text: 'Dívida quitada é alma lavada e limite restaurado! 🚿💳', type: 'funny' },
  { text: 'Hoje eu acordei com vontade de vencer... especialmente os boletos! 🏆🥊', type: 'funny' },
  { text: 'Dinheiro não compra felicidade, mas paga boleto em dia que dá a mesma paz! 🧘‍♂️✨', type: 'funny' },
  { text: 'A vida é feita de escolhas: ou o lanche por impulso ou a viagem dos sonhos! ✈️🍔', type: 'funny' },

  // Frases Motivacionais & Alta Performance Financeira
  { text: 'Trabalhe duro para que um dia o preço não importe... mas hoje, confira o saldo! 🚀', type: 'motivational' },
  { text: 'Quem guarda sempre tem... e quem paga em dia dorme tranquilo! 😴🛌', type: 'motivational' },
  { text: 'Status de hoje: Mais focado que o vencimento do cartão de crédito! 🎯', type: 'motivational' },
  { text: 'Mente sã, corpo são e todas as contas pagas antes do prazo! 🧠💪', type: 'motivational' },
  { text: 'A paz de ver um comprovante de pagamento verdinho não tem preço! 🟢✨', type: 'motivational' },
  { text: 'Evite juros: o melhor amigo do seu bolso é o pagamento pontual! 🤝💰', type: 'motivational' },
  { text: 'Felicidade de adulto é abrir o extrato e ver que sobrou dinheiro! 🤑🙌', type: 'motivational' },
  { text: 'Controle financeiro é poder dizer "não" hoje para dizer "sim" amanhã! 💎', type: 'motivational' },
  { text: 'Seja mais forte que a tentação daquela compra com frete grátis! 📦🛍️', type: 'motivational' },
  { text: 'Cada real economizado é um soldado trabalhando para o seu futuro! 💂‍♂️🪙', type: 'motivational' },
  { text: 'Boleto pago é sinônimo de consciência limpa e final de semana tranquilo! 🏖️🍹', type: 'motivational' },
  { text: 'Dívida não é castigo, é só um aviso de que você precisa organizar a casa! 🏠🧹', type: 'motivational' },
  { text: 'Não deixe para pagar amanhã o boleto que vence hoje! ⏰⚠️', type: 'motivational' },
  { text: 'Quem planeja o mês não passa sufoco no dia 20! 📆✨', type: 'motivational' },
  { text: 'Sucesso financeiro não é sorte, é disciplina diária e constância! 📈🔥', type: 'motivational' },
  { text: 'Pagar conta em dia é o autocuidado mais maduro que existe! 🧖‍♀️💅', type: 'motivational' },
  { text: 'O futuro agradece cada centavo que você não jogou fora hoje! 🔮🌱', type: 'motivational' },
  { text: 'Foque nas soluções, não nos juros. Você é maior que qualquer conta! 🌟', type: 'motivational' },
  { text: 'Um brinde a nós que trabalhamos duro e mantemos as contas no verde! 🥂💚', type: 'motivational' },
  { text: 'Respira fundo: um boleto por vez e no final tudo se ajeita! 🌬️📑', type: 'motivational' },
  { text: 'O segredo da riqueza não é ganhar muito, é não gastar o que não tem! 🧠🔑', type: 'motivational' },
  { text: 'Nada como a sensação de deitar a cabeça no travesseiro sem dever ninguém! 🛏️💤', type: 'motivational' },
  { text: 'Hoje é um ótimo dia para quitar pendências e liberar espaço mental! 🚀', type: 'motivational' },
  { text: 'Corte os excessos hoje para colher a liberdade financeira amanhã! 🌳🌾', type: 'motivational' },
  { text: 'Cartão de crédito é bom, mas o limite quem manda é você! 💳👑', type: 'motivational' },
  { text: 'Nunca subestime o poder de guardar R$ 10 todo santo dia! 🐷🪙', type: 'motivational' },
  { text: 'Não espere sobrar para poupar: poupe primeiro, viva com o restante! 🛡️', type: 'motivational' },
  { text: 'Venceu mais um mês e adivinha quem venceu junto? Você! 🥇🎉', type: 'motivational' },
  { text: 'Disciplina financeira não tira sua liberdade, ela compra sua liberdade! 🗽', type: 'motivational' },
  { text: 'Pagar à vista com desconto é a melhor sensação do mercado financeiro! 🏷️🤩', type: 'motivational' },
  { text: 'A riqueza começa na mente e se concretiza no controle das contas! 💡', type: 'motivational' },
  { text: 'Tenha paciência: grandes impérios foram construídos pedra por pedra e real por real! 🏰', type: 'motivational' },
  { text: 'Quem tem reserva de emergência não se desespera quando a chuva aperta! ☔🛡️', type: 'motivational' },
  { text: 'Hoje você está mais perto da sua liberdade financeira do que ontem! 🏁', type: 'motivational' },
  { text: 'Comemore cada conta paga: cada passo conta na sua caminhada de sucesso! 🎈🎊', type: 'motivational' },
  { text: 'Alta performance começa com controle total. Domine seus números! 📊', type: 'impact' },
  { text: 'Disciplina operacional é o segredo do crescimento sustentável! ⚡', type: 'impact' },
  { text: 'O detalhe que você controla hoje define o patrimônio de amanhã! 🏆', type: 'impact' },

  // Mais Frases Engraçadas & Realistas
  { text: 'Eu até tento ser econômico, mas aí a vida inventa um boleto novo! 🤦‍♂️😂', type: 'funny' },
  { text: 'Status: fingindo que não vi o valor da fatura pra não estragar meu dia! 🙈💳', type: 'funny' },
  { text: 'O dinheiro não traz felicidade, mas a notificação de conta paga traz um alívio danado! 💆‍♂️✨', type: 'funny' },
  { text: 'Quem nunca parcelou uma pizza em 3 vezes não sabe o que é viver perigosamente! 🍕💳', type: 'funny' },
  { text: 'Se o dinheiro sumisse tão rápido quanto a minha paciência com juros, eu tava perdido! 😅🌪️', type: 'funny' },
  { text: 'O amor é cego, mas o extrato bancário enxerga em 4K Ultra HD! 📺🧐', type: 'funny' },
  { text: 'Boleto é igual parente chato no domingo: chega sem avisar e fica até você resolver! 🏠📑', type: 'funny' },
  { text: 'Não deixe para pagar amanhã o juro que você pode economizar hoje! 💰🏃', type: 'funny' },
  { text: 'Vontade de gastar: 100%. Saldo na conta: favor tentar novamente mais tarde! 🚫💳', type: 'funny' },
  { text: 'Minha meta financeira é poder passar o cartão sem prender a respiração! 🧘‍♀️💳', type: 'funny' },
  { text: 'Pagar conta em dia não dá troféu, mas evita uma dor de cabeça nível hard! 🏆🤕', type: 'funny' },
  { text: 'O PIX foi a invenção do século para o dinheiro sumir na velocidade da luz! ⚡💸', type: 'funny' },
  { text: 'Coração quentinho e carteira no azul: a meta suprema do mês! 💖💙', type: 'funny' },
  { text: 'Quando a fatura chega, a gente descobre que teve mais vida social do que lembrava! 🥳🧾', type: 'funny' },
  { text: 'O dinheiro que vai volta... mas bem que podia trazer amigos! 🤝🪙', type: 'funny' },

  // Mais Frases Motivacionais & Liberdade Financeira
  { text: 'Pequenas economias diárias constroem a independência que dura a vida toda! 🧱🏰', type: 'motivational' },
  { text: 'Não trabalhe apenas pelo dinheiro; faça o seu dinheiro trabalhar para a sua paz! 🧘‍♂️🌱', type: 'motivational' },
  { text: 'Você não precisa ser perfeito no dinheiro, precisa apenas ser constante e consciente! 🎯📈', type: 'motivational' },
  { text: 'Cada boleto quitado é um degrau a menos de preocupação e um a mais de liberdade! 🪜✨', type: 'motivational' },
  { text: 'O seu eu do futuro vai agradecer imensamente pelo controle que você tem hoje! ⏳🙌', type: 'motivational' },
  { text: 'O segredo da tranquilidade financeira é viver um degrau abaixo do que você ganha! 🏡🕊️', type: 'motivational' },
  { text: 'Contas organizadas abrem espaço para novos sonhos e maiores conquistas! 🚀🌌', type: 'motivational' },
  { text: 'Quem domina os pequenos gastos não é dominado pelas grandes dívidas! 🛡️💼', type: 'motivational' },
  { text: 'Pagar em dia é a forma mais prática de valorizar o suor do seu trabalho! 💧💎', type: 'motivational' },
  { text: 'Foco no progresso e não na perfeição. Hoje você venceu mais uma etapa! 🏁🥇', type: 'motivational' },
  { text: 'A melhor sensação do mundo é saber exatamente para onde foi cada centavo do seu mês! 🗺️🔍', type: 'motivational' },
  { text: 'Seja o CEO da sua própria vida financeira: corte custos inúteis e invista no seu futuro! 💼📊', type: 'motivational' },
  { text: 'A calma de um orçamento planejado não tem concorrente no mercado! 🍃☕', type: 'motivational' },
  { text: 'Hoje é um ótimo momento para dar o check que faltava e relaxar! ✅🌴', type: 'motivational' },
  { text: 'A disciplina de hoje é a tranquilidade absoluta de amanhã. Continue firme! 🦾⭐', type: 'motivational' },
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
