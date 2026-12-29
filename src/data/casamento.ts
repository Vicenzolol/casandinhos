// Informações do casamento exibidas no site principal.
// Campos vazios ('') aparecem como "Em breve" na página.

export const casamento = {
  noivos: 'Vicenzo & Flaviana',

  // Data oficial (AAAA-MM-DD) e horário de Brasília (HH:MM).
  // Horário vazio aparece como "Horário a confirmar" e o calendário salva o dia inteiro.
  data: '2027-02-27',
  horario: '16:00',
  // Aviso logo abaixo do horário, no convite e na página inicial. Vazio = não aparece.
  avisoHorario: 'A entrada do buffet já começa a ser servida nesse horário.',
  // Prazo para confirmar presença (AAAA-MM-DD). Vazio = não aparece no convite nem na mensagem.
  confirmarAte: '2027-01-18',
  // Duração estimada da festa, só para o convite de calendário.
  duracaoHoras: 8,

  // Um parágrafo por linha
  historia: [
    'Tudo começou com uma conversa, em 28 de agosto de 2023. Uma mensagem puxou a outra, e desde então não passamos um único dia sem nos falar.',
    'Em 9 de dezembro de 2023, a conversa virou namoro. E o dia já veio completo: foi quando Vicenzo conheceu os sogros.',
    'Em 13 de fevereiro de 2024, foi a vez de Flaviana conhecer os sogros. Nossos pais também se encontraram pela primeira vez nesse dia, em Muqui, e as duas famílias começaram a virar uma só.',
    'Em 20 de outubro de 2026, dissemos sim ao pedido mais importante da nossa vida e ficamos noivos. Desde então, contamos os dias, ansiosos pela vida a dois.',
    'Se naquele dia em Muqui duas famílias começaram a virar uma só, no dia 27 de fevereiro de 2027 vamos começar a nossa. E queremos você ao nosso lado quando esse capítulo começar.',
  ].join('\n\n'),

  // Música ambiente do site (vídeo do YouTube). Volume de 0 a 100.
  musica: { youtubeId: 'J-BsbKzwEec', volume: 10 },

  // Cores preferidas para a casa, mostradas num aviso no topo da lista de presentes.
  // Cada item também pode ter a sua própria cor (campo "Cor preferida" no admin).
  coresPreferidas: [
    { nome: 'off-white', hex: '#F4EFE3' },
  ],

  local: {
    nome: 'Condomínio Siri na Lata',
    cidade: 'Marataízes - ES',
    // Se o endereço ficar vazio, o mapa busca por nome + cidade.
    endereco: 'Timbó, Marataízes - ES, 29345-000',
    // Links opcionais do local (vazios não aparecem).
    links: '',
    instagram: '',
  },
};

export const temHorario = casamento.horario !== '';

// Com horário: o momento da cerimônia. Sem horário: o começo do dia (meia-noite em Brasília).
export const inicioCasamento = new Date(`${casamento.data}T${temHorario ? casamento.horario : '00:00'}:00-03:00`);
export const fimCasamento = new Date(
  inicioCasamento.getTime() + (temHorario ? casamento.duracaoHoras : 24) * 3600_000,
);

// As fotos dos convidados abrem no começo do dia do casamento (meia-noite em Brasília) e continuam abertas depois.
export const aberturaFotos = new Date(`${casamento.data}T00:00:00-03:00`);
export const fotosLiberadas = () => Date.now() >= aberturaFotos.getTime();

const [ano, mes, dia] = casamento.data.split('-');
export const dataCurta = `${dia}.${mes}.${ano}`;         // 27.02.2027
export const dataEspacada = `${dia} · ${mes} · ${ano}`;  // 27 · 02 · 2027

export const prazoConfirmacao = casamento.confirmarAte.split('-').reverse().slice(0, 2).join('/'); // 31/01

export function buscaDoLocal() {
  const { nome, cidade, endereco } = casamento.local;
  return endereco ? `${nome} - ${endereco}` : `${nome}, ${cidade}`;
}

export const eventoCasamento = {
  titulo: `Casamento ${casamento.noivos}`,
  descricao: 'Mais informações em https://casandinhos.vercel.app/inicio',
  local: buscaDoLocal(),
  inicio: inicioCasamento,
  fim: fimCasamento,
  diaInteiro: !temHorario,
};
