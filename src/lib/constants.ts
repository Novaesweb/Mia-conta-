import { ExpenseCategory, PaymentMethod } from '../types';

export const FAITH_AND_WISDOM_PHRASES: Array<{ text: string; reference: string }> = [
  { text: 'O Senhor é o meu pastor; de nada terei falta. Confie, organize e siga em paz!', reference: 'Salmos 23:1' },
  { text: 'Entrega o teu caminho ao Senhor; confia nele, e ele tudo fará.', reference: 'Salmos 37:5' },
  { text: 'Os planos bem elaborados levam à fartura; mas o apressado sempre acaba na miséria.', reference: 'Provérbios 21:5' },
  { text: 'Tudo posso naquele que me fortalece. Um passo de cada vez e suas contas ficam em dia!', reference: 'Filipenses 4:13' },
  { text: 'O meu Deus suprirá todas as necessidades de vocês, de acordo com as suas gloriosas riquezas.', reference: 'Filipenses 4:19' },
  { text: 'Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.', reference: 'Provérbios 16:3' },
  { text: 'A bênção do Senhor traz riqueza, e não inclui dor alguma.', reference: 'Provérbios 10:22' },
  { text: 'Quem é fiel no pouco, também é fiel no muito. Cuide bem do que Deus confiou às suas mãos!', reference: 'Lucas 16:10' },
  { text: 'Não andem ansiosos por coisa alguma, mas em tudo apresentem seus pedidos a Deus com gratidão.', reference: 'Filipenses 4:6' },
  { text: 'Honra ao Senhor com os teus bens e com as primícias de toda a tua renda.', reference: 'Provérbios 3:9' },
  { text: 'O Senhor abrirá o céu, o depósito do seu tesouro, para abençoar todo o trabalho das suas mãos.', reference: 'Deuteronômio 28:12' },
  { text: 'Porque sou eu que conheço os planos que tenho para vocês, planos de fazê-los prosperar e dar esperança.', reference: 'Jeremias 29:11' },
  { text: 'Peça a Deus sabedoria para administrar cada recurso; Ele dá generosamente a todos.', reference: 'Tiago 1:5' },
  { text: 'Deite-se em paz e durma tranquilo, pois só o Senhor faz você viver em segurança.', reference: 'Salmos 4:8' },
  { text: 'Deus não falha na provisão! Faça a sua parte com disciplina e descanse o coração.', reference: 'Mateus 6:33' },
  { text: 'O coração grato atrai paz e clareza até nos dias de contas apertadas. Deus está no controle!', reference: '1 Tessalonicenses 5:18' },
  { text: 'A sabedoria protege assim como o dinheiro protege, mas a sabedoria preserva a vida de quem a possui.', reference: 'Eclesiastes 7:12' },
  { text: 'Onde há ordem e oração, há paz no lar e prosperidade no caminho. Siga firme na fé!', reference: '1 Coríntios 14:40' },
  { text: 'Esforça-te e tem bom ânimo! O Senhor teu Deus é contigo por onde quer que andares.', reference: 'Josué 1:9' },
  { text: 'Que a paz de Cristo governe o seu coração e abençoe as suas finanças hoje e sempre!', reference: 'Colossenses 3:15' },
];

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

  // Mais 18 Frases Extras Engraçadas & Motivacionais
  { text: 'Minha conta bancária faz dieta sem eu pedir! 💸🥗', type: 'funny' },
  { text: 'Boleto pago é melhor do que massagem nas costas! 💆‍♂️✨', type: 'funny' },
  { text: 'Se controle financeiro fosse esporte olímpico, hoje eu levava o ouro! 🥇🏟️', type: 'funny' },
  { text: 'O segredo do sucesso é não deixar a fatura descobrir quanto você se divertiu! 🤫🎉', type: 'funny' },
  { text: 'Não reclame do boleto: ele só existe porque você teve coragem de viver! 🦁🧾', type: 'funny' },
  { text: 'Dinheiro bem cuidado multiplica; dinheiro ignorado evapora! 💧💨', type: 'motivational' },
  { text: 'Hoje o meu saldo sorriu para mim... e eu chorei de emoção! 🥹💵', type: 'funny' },
  { text: 'Cuidado com o "só uma parcelinha": de grão em grão a galinha estoura o cartão! 🐔💳', type: 'funny' },
  { text: 'A melhor vingança contra a inflação é pagar tudo à vista e com desconto! 🎯🏷️', type: 'motivational' },
  { text: 'Menos "compre por impulso" e mais "investi com orgulho"! 🚀💎', type: 'motivational' },
  { text: 'Quem organiza o mês dorme igual bebê e acorda igual rei! 👑😴', type: 'motivational' },
  { text: 'A paz de não ter cobrador te ligando não tem preço no Serasa! 📞🚫', type: 'funny' },
  { text: 'O café te acorda, mas o boleto no vencimento te deixa ligadão em 220V! ⚡☕', type: 'funny' },
  { text: 'Viva de acordo com o seu bolso, não de acordo com o story dos outros! 📱🙅‍♂️', type: 'motivational' },
  { text: 'Conta paga é medalha de honra ao mérito da vida adulta! 🎖️🧑‍💼', type: 'funny' },
  { text: 'Mais vale um real no cofrinho do que dez reais na mão do banco cobrando juros! 🏦🐷', type: 'motivational' },
  { text: 'Quem tem pressa de pagar colhe a calma de sobrar! 🌾🕊️', type: 'motivational' },
  { text: 'O futuro é feito das escolhas que você faz hoje com a sua carteira! 🔮🪙', type: 'motivational' },

  // + 18 Novas Frases de Impacto & Humor
  { text: 'Dinheiro não traz felicidade, mas pagar boleto e sobrar troco chega bem perto! 🥳💸', type: 'funny' },
  { text: 'Não deixe para amanhã a conta que vence hoje. Juros não dormem em serviço! ⏳🚫', type: 'motivational' },
  { text: 'Cartão de crédito é igual fogo: aquece se souber usar, queima se descuidar! 🔥💳', type: 'motivational' },
  { text: 'A sensação de marcar "Pago" é o verdadeiro SPA da alma financeira! 💆‍♀️✅', type: 'funny' },
  { text: 'Sua independência financeira começa no "não" que você diz aos caprichos de hoje! 🛑💎', type: 'motivational' },
  { text: 'Se o dinheiro falasse, o meu diria: "Tchau, te vejo no próximo salário!" 👋😂', type: 'funny' },
  { text: 'Organização financeira não tira a sua liberdade; ela garante que você nunca a perca! 🕊️🔐', type: 'motivational' },
  { text: 'Boleto vencendo hoje? Respira fundo, dá o play no PIX e segue o jogo vitorioso! 🏆📲', type: 'motivational' },
  { text: 'Quem tem meta clara não se perde nas promoções que não precisa! 🎯🛍️', type: 'motivational' },
  { text: 'Minha fatura do cartão é uma montanha-russa de emoções sem cinto de segurança! 🎢🤯', type: 'funny' },
  { text: 'Cada centavo economizado hoje é um pedaço a mais de sossego amanhã! 🧱🧘‍♂️', type: 'motivational' },
  { text: 'Pagar as contas antes de gastar com lazer é o superpoder dos adultos de sucesso! 🦸‍♂️💼', type: 'motivational' },
  { text: 'O melhor café da manhã é aquele acompanhado de todas as contas do dia pagas! 🥐☕', type: 'funny' },
  { text: 'Seja fiel ao seu orçamento: ele é o mapa que leva até os seus maiores sonhos! 🗺️🌟', type: 'motivational' },
  { text: 'A vida é curta demais para passar o fim do mês com medo de abrir o aplicativo do banco! 😅📱', type: 'funny' },
  { text: 'Hoje você dá o primeiro passo, amanhã você colhe a liberdade total! 🚀🪴', type: 'motivational' },
  { text: 'Poupar não é sobre cortar tudo, é sobre escolher o que realmente importa! ✂️🎯', type: 'motivational' },
  { text: 'Um brinde a quem olha a fatura e sabe exatamente o que está pagando! 🥂🧾', type: 'motivational' },
];

// Frases Especiais de Bom Dia com Fé e Lembrete de Contas
export const MORNING_REMINDER_PHRASES: string[] = [
  '🙏 Bom dia! Entregue o seu dia e suas finanças nas mãos de Deus — com fé e organização, tudo dá certo!',
  '✨ Bom dia! Que a bênção do Senhor alcance o seu trabalho hoje e traga paz para todas as suas contas!',
  '📖 Bom dia! "Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos." (Pv 16:3)',
  '🕊️ Bom dia! Comece a manhã agradecendo a Deus pela provisão e colocando suas contas em ordem com tranquilidade.',
  '☕ Bom dia! Um café bem forte e um PIX bem feito para começar o dia com o pé direito!',
  '☀️ Bom dia! O sol já raiou e os boletos também acordaram cheios de energia. Bora zerar essas contas!',
  '🌅 Bom dia! Nada combina mais com a manhã do que cheirinho de café e comprovante de pagamento no verde.',
  '🥐 Bom dia! Pão quente na mesa e boletos pagos na gaveta: a verdadeira definição de paz matinal.',
  '✨ Bom dia, campeão! Hoje é dia de dar tchau para as pendências e começar o dia no controle total.',
  '🌤️ Bom dia! Acordou disposto? Aproveite essa energia para pagar as contas logo cedo e curtir o resto do dia leve!',
  '☕ Bom dia! Primeiro o café, depois o boleto, e aí sim o dia começa de verdade!',
  '🚀 Bom dia! Quem paga cedo não passa sufoco à tarde. Dá uma olhada nas contas de hoje e manda bala!',
  '🌞 Bom dia! Mais um dia novinho em folha para você mostrar quem é que manda no seu dinheiro!',
  '🧘‍♂️ Bom dia! Respire fundo, tome uma água e lembre-se: conta paga antes do prazo é paz de espírito o dia todo.',
  '💪 Bom dia! Força na peruca que o dia promete e as contas de hoje estão prontas para serem liquidadas!',
  '🐦 Bom dia! Passarinho que acorda cedo bebe água limpa... e quem paga boleto cedo não paga juros!',
  '🌻 Bom dia! Que o seu dia seja tão produtivo quanto a sua vontade de zerar todas as contas pendentes!',
  '☕ Bom dia! Acordar sabendo o que tem pra pagar é o primeiro passo para nunca ser pego de surpresa!',
  '⚡ Bom dia! Energia positiva ativada: confira as contas de hoje e liquide tudo antes do almoço.',
  '🎯 Bom dia! Meta matinal: 1 xícara de café, 0 desculpas e todas as contas do dia no verde!',
  '🌈 Bom dia! Comece o dia tirando o peso das pendências da cabeça. Conta paga, mente sã!',
  '🔋 Bom dia! Bateria recarregada e bolso organizado: hoje você vai vencer mais uma batalha financeira!',
  '🥪 Bom dia! Tomou seu café da manhã? Agora é hora de alimentar a sua tranquilidade pagando as contas em dia.',
  '🎉 Bom dia! Hoje pode ser o dia em que você quita aquela parcela chata e fica livre. Bora lá!',
  '🔔 Bom dia! Passando para dar aquele toque amigo: confira as contas que vencem hoje e evite surpresas.',
  '🌊 Bom dia! Que o seu dia flua calmo e sem estresse financeiro. Mantenha as contas em dia e relaxe!',
  '🏆 Bom dia! Grandes conquistas começam com pequenos hábitos matinais. Revise suas despesas e vença!',
  '💡 Bom dia! O melhor investimento da sua manhã é dedicar 2 minutinhos para deixar suas finanças organizadas.',
  '👑 Bom dia! O dia é seu, o controle é seu e os boletos não mandam em você. Bora vencer hoje!',
  '🥞 Bom dia! Desperte com foco: abra o app, dê uma olhadinha nas contas a pagar e sinta o alívio de ter tudo na mão.',
  '☕ Bom dia com energia! Café passado, disposição lá em cima e controle absoluto das contas de hoje!',
  '🌟 Bom dia! Que a sua manhã seja iluminada e que você liquide qualquer pendência com facilidade e rapidez!',
  '⏰ Bom dia! Não deixe a correria do dia apagar o seu planejamento. Verifique as contas hoje cedo!',
  '🚀 Bom dia! Vamos fazer deste dia um exemplo de disciplina financeira e muito sucesso!',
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

export interface AccountIconOption {
  id: string;
  emoji: string;
  label: string;
  bg: string;
  categoryDefault?: ExpenseCategory;
}

export const ACCOUNT_ICONS: AccountIconOption[] = [
  // 10 Já existentes
  { id: 'moradia', emoji: '🏠', label: 'Casa', bg: 'bg-blue-100 text-blue-800', categoryDefault: 'Moradia' },
  { id: 'alimentacao', emoji: '🛒', label: 'Mercado', bg: 'bg-amber-100 text-amber-800', categoryDefault: 'Alimentação' },
  { id: 'transporte', emoji: '🚗', label: 'Carro', bg: 'bg-orange-100 text-orange-800', categoryDefault: 'Transporte' },
  { id: 'lazer', emoji: '🍿', label: 'Lazer', bg: 'bg-purple-100 text-purple-800', categoryDefault: 'Lazer' },
  { id: 'saude', emoji: '💊', label: 'Remédio', bg: 'bg-rose-100 text-rose-800', categoryDefault: 'Saúde' },
  { id: 'educacao', emoji: '📚', label: 'Estudo', bg: 'bg-cyan-100 text-cyan-800', categoryDefault: 'Educação' },
  { id: 'cartao', emoji: '💳', label: 'Cartão', bg: 'bg-violet-100 text-violet-800', categoryDefault: 'Cartão de Crédito' },
  { id: 'servicos', emoji: '⚡', label: 'Luz/Energia', bg: 'bg-emerald-100 text-emerald-800', categoryDefault: 'Serviços' },
  { id: 'investimentos', emoji: '📈', label: 'Investimento', bg: 'bg-teal-100 text-teal-800', categoryDefault: 'Investimentos' },
  { id: 'outros', emoji: '📦', label: 'Outros', bg: 'bg-slate-100 text-slate-800', categoryDefault: 'Outros' },

  // + 12 Imagens Anteriores
  { id: 'celular', emoji: '📱', label: 'Celular', bg: 'bg-indigo-100 text-indigo-800' },
  { id: 'wifi', emoji: '🌐', label: 'Internet', bg: 'bg-sky-100 text-sky-800' },
  { id: 'agua', emoji: '💧', label: 'Água', bg: 'bg-cyan-100 text-cyan-800' },
  { id: 'delivery', emoji: '🍕', label: 'Lanche/Pizza', bg: 'bg-red-100 text-red-800' },
  { id: 'compras', emoji: '🛍️', label: 'Compras', bg: 'bg-pink-100 text-pink-800' },
  { id: 'gasolina', emoji: '⛽', label: 'Gasolina', bg: 'bg-amber-100 text-amber-800' },
  { id: 'pet', emoji: '🐶', label: 'Pet/Vet', bg: 'bg-yellow-100 text-yellow-800' },
  { id: 'academia', emoji: '🏋️', label: 'Academia', bg: 'bg-lime-100 text-lime-800' },
  { id: 'viagem', emoji: '✈️', label: 'Viagem', bg: 'bg-blue-100 text-blue-800' },
  { id: 'games', emoji: '🎮', label: 'Streaming/Jogo', bg: 'bg-purple-100 text-purple-800' },
  { id: 'medico', emoji: '🩺', label: 'Médico/Dentista', bg: 'bg-emerald-100 text-emerald-800' },
  { id: 'boleto', emoji: '🧾', label: 'Boleto/Taxa', bg: 'bg-zinc-100 text-zinc-800' },

  // + 15 Novas Imagens Pequenas Solicitadas
  { id: 'luz_lampada', emoji: '💡', label: 'Energia/Luz', bg: 'bg-yellow-100 text-yellow-800' },
  { id: 'filhos', emoji: '👶', label: 'Filhos/Creche', bg: 'bg-pink-100 text-pink-800' },
  { id: 'roupas', emoji: '👗', label: 'Moda/Roupas', bg: 'bg-purple-100 text-purple-800' },
  { id: 'beleza', emoji: '💇', label: 'Salão/Beleza', bg: 'bg-fuchsia-100 text-fuchsia-800' },
  { id: 'presente', emoji: '🎁', label: 'Presente', bg: 'bg-rose-100 text-rose-800' },
  { id: 'seguro', emoji: '🛡️', label: 'Seguro', bg: 'bg-blue-100 text-blue-800' },
  { id: 'banco', emoji: '🏦', label: 'Financ./Banco', bg: 'bg-indigo-100 text-indigo-800' },
  { id: 'cafe', emoji: '☕', label: 'Café/Padaria', bg: 'bg-amber-100 text-amber-800' },
  { id: 'reforma', emoji: '🔨', label: 'Reforma/Obra', bg: 'bg-orange-100 text-orange-800' },
  { id: 'limpeza', emoji: '🧼', label: 'Limpeza/Faxina', bg: 'bg-teal-100 text-teal-800' },
  { id: 'onibus', emoji: '🚌', label: 'Ônibus/Metrô', bg: 'bg-cyan-100 text-cyan-800' },
  { id: 'churrasco', emoji: '🥩', label: 'Açougue/Carnes', bg: 'bg-red-100 text-red-800' },
  { id: 'tv_assinatura', emoji: '📺', label: 'TV/Streaming', bg: 'bg-violet-100 text-violet-800' },
  { id: 'festa', emoji: '🎂', label: 'Festa/Niver', bg: 'bg-pink-100 text-pink-800' },
  { id: 'trabalho', emoji: '💼', label: 'MEI/Impostos', bg: 'bg-slate-100 text-slate-800' },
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
