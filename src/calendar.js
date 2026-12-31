// A calendar file for the day the late evidence is in.
const escape = text => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

// Calendar lines can hold 75 bytes. Longer ones carry on after a line break and a space.
function fold(line) {
  const bytes = new TextEncoder();
  const lines = [''];
  for (const letter of line) {
    if (bytes.encode(lines.at(-1) + letter).length > 73) lines.push('');
    lines[lines.length - 1] += letter;
  }
  return lines.join('\r\n ');
}

export function reminder({ id, day, title, note, link }, now = new Date()) {
  const plain = text => text.replaceAll('-', '');
  const next = new Date(day + 'T00:00:00Z');
  next.setUTCDate(next.getUTCDate() + 1);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ship or Hold//EN', 'BEGIN:VEVENT',
    `UID:${id}@ship-or-hold`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${plain(day)}`, `DTEND;VALUE=DATE:${plain(next.toISOString().slice(0, 10))}`,
    `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(`${note}\n\n${link}`)}`, `URL:${link}`,
    'CLASS:PRIVATE', 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${escape(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
