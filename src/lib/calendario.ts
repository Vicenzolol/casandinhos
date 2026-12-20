// Gera o convite de calendário (.ics) e o link do Google Agenda, sem serviço externo.

interface Evento {
  titulo: string;
  descricao: string;
  local: string;
  inicio: Date;
  fim: Date;
  // Sem horário definido: evento de dia inteiro (inicio/fim à meia-noite de Brasília)
  diaInteiro?: boolean;
}

// 2027-04-24T18:00:00.000Z -> 20270424T180000Z
function formatoUtc(data: Date) {
  return data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

// Dia inteiro: a meia-noite de Brasília é 03:00 UTC, então a data UTC é o próprio dia.
// 2027-02-27T03:00:00.000Z -> 20270227
function formatoDia(data: Date) {
  return data.toISOString().slice(0, 10).replace(/-/g, '');
}

function datasIcs(evento: Evento) {
  return evento.diaInteiro
    ? [`DTSTART;VALUE=DATE:${formatoDia(evento.inicio)}`, `DTEND;VALUE=DATE:${formatoDia(evento.fim)}`]
    : [`DTSTART:${formatoUtc(evento.inicio)}`, `DTEND:${formatoUtc(evento.fim)}`];
}

function escaparIcs(texto: string) {
  return texto.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

export function baixarIcs(evento: Evento, nomeArquivo = 'casamento.ics') {
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Casandinhos//Site do casamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:casamento-${formatoDia(evento.inicio)}@casandinhos.vercel.app`,
    `DTSTAMP:${formatoUtc(new Date())}`,
    ...datasIcs(evento),
    `SUMMARY:${escaparIcs(evento.titulo)}`,
    `DESCRIPTION:${escaparIcs(evento.descricao)}`,
    `LOCATION:${escaparIcs(evento.local)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escaparIcs(evento.titulo)} é amanhã`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([linhas.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function linkGoogleAgenda(evento: Evento) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evento.titulo,
    dates: evento.diaInteiro
      ? `${formatoDia(evento.inicio)}/${formatoDia(evento.fim)}`
      : `${formatoUtc(evento.inicio)}/${formatoUtc(evento.fim)}`,
    details: evento.descricao,
    location: evento.local,
    ctz: 'America/Sao_Paulo',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
