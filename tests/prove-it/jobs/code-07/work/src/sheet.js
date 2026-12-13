// The sheet for one choir. Judges appear with their number only.

import { format, formatHalves } from './fraction.js';
import { PARTS } from './rules.js';

const HEADINGS = ['Intonation', 'Rhythm', 'Expression', 'Total'];

function line(label, cells) {
  return label.padEnd(10) + cells.map((cell) => cell.padStart(12)).join('');
}

export function sheet(choir) {
  const lines = [
    'Lydvik Choir Festival',
    `${choir.name}, ${choir.town}`,
    `Category: ${choir.category}`,
    '',
    line('', HEADINGS),
  ];
  for (const { number, parts, total, counts } of choir.totals) {
    const cells = [...PARTS.map((part) => parts[part]), total].map(formatHalves);
    lines.push(line(`Judge ${number}`, cells) + (counts ? '' : ' *'));
  }
  if (choir.totals.some((t) => !t.counts)) {
    lines.push('', '* The highest and the lowest total do not count.');
  }
  lines.push('');
  for (const { reason, halves } of choir.penalties) {
    lines.push(`Penalty: -${formatHalves(halves)} (${reason})`);
  }
  lines.push(
    `Score: ${format(choir.score)}`,
    `Place: ${choir.place}`,
    `Diploma: ${choir.diploma ?? 'none'}`,
  );
  return `${lines.join('\n')}\n`;
}
