export interface CalendarDay {
  /** Mês e dia: `09-03`. */
  day: string;
  total: number;
  names: string[];
}

const escape = (text: string): string => text.replace(/[\\;,]/g, String.raw`\$&`).replace(/\r?\n/g, ' ');

/** O formato aceita até 75 bytes por linha. A continuação começa com espaço. */
function fold(line: string): string {
  const lines = [''];
  for (const char of line) {
    const last = lines.at(-1) ?? '';
    if (Buffer.byteLength(last + char) > 73) lines.push(` ${char}`);
    else lines[lines.length - 1] = last + char;
  }
  return lines.join('\r\n');
}

/** Calendário para assinar no celular: um evento por dia do ano, que se repete todo ano. */
export function toCalendar(days: CalendarDay[], site: string): string {
  const events = days.flatMap(({ day, total, names }) => {
    const [month, date] = day.split('-').map(Number);
    const more = total > names.length ? ` e mais ${total - names.length}` : '';
    return [
      'BEGIN:VEVENT',
      `UID:${day}@familia-coelho-rodrigues`,
      'DTSTAMP:20260101T000000Z',
      // 2024 é bissexto: 29 de fevereiro também existe.
      `DTSTART;VALUE=DATE:2024${day.replace('-', '')}`,
      'RRULE:FREQ=YEARLY',
      'TRANSP:TRANSPARENT',
      `SUMMARY:${escape(`Coelho Rodrigues: ${total === 1 ? '1 data da família' : `${total} datas da família`}`)}`,
      `DESCRIPTION:${escape(`${names.join(', ')}${more}. ${site}/aniversarios?dia=${month}-${date}`)}`,
      'END:VEVENT',
    ];
  });
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Família Coelho Rodrigues//Aniversários//PT', 'X-WR-CALNAME:Família Coelho Rodrigues', ...events, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
