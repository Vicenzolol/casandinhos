// Informações do casamento exibidas no site principal.
// Campos vazios ('') aparecem como "Em breve" na página.

export const casamento = {
  noivos: 'Vicenzo & Flaviana',

  // Data oficial (AAAA-MM-DD) e horário de Brasília (HH:MM).
  // Horário vazio aparece como "Horário a confirmar" e o calendário salva o dia inteiro.
  data: '2027-02-27',
  horario: '16:30',
  // Prazo para confirmar presença (AAAA-MM-DD). Vazio = não aparece no convite nem na mensagem.
  confirmarAte: '2027-01-18',
  // Duração estimada da festa, só para o convite de calendário.
  duracaoHoras: 8,

  historia: '',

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
