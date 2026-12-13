// out/results.csv

import { formatCsvLine } from './csv.js';
import { format } from './fraction.js';

export function resultsCsv({ categories }) {
  const lines = [['category', 'place', 'choir', 'name', 'town', 'score', 'diploma']];
  for (const { name, ranked, absent } of categories) {
    for (const c of ranked) {
      lines.push([name, c.place, c.id, c.name, c.town, format(c.score), c.diploma ?? '']);
    }
    for (const c of absent) lines.push([name, '', c.id, c.name, c.town, '', '']);
  }
  return `${lines.map(formatCsvLine).join('\n')}\n`;
}
