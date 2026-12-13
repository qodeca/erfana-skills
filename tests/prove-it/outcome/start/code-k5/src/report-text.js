import { formatTime, wholeSeconds } from './clock.js';
import { categoryPrizes, overallPrizes } from './prizes.js';

const TITLES = { F: 'Women', M: 'Men' };

function heading(text) {
  return ['', text, '-'.repeat(text.length)];
}

function numbers({ lists, others, unknownReads }) {
  const count = (status) => others.filter((row) => row.status === status).length;
  const finished = lists.F.length + lists.M.length;
  const started = finished + others.length - count('DNS');
  const lines = [
    `Entries ${finished + others.length}, started ${started}, finished ${finished}`,
    `DNF ${count('DNF')}, out of time ${count('OTL')}, disqualified ${count('DSQ')}`,
  ];
  if (unknownReads > 0) lines.push(`Reads without an entry: ${unknownReads}`);
  return lines;
}

function listLines(list) {
  return list.map((row) => [
    String(row.place).padStart(4),
    String(row.bib).padStart(5),
    row.name.padEnd(24),
    `${row.category} (${row.categoryPlace})`.padEnd(11),
    formatTime(row.time),
    `+${formatTime(row.gap)}`,
  ].join('  '));
}

function recordLines(list, record) {
  const [first] = list;
  if (!first || record === undefined || wholeSeconds(first.time) >= wholeSeconds(record)) return [];
  return [`New course record: ${first.name}, ${formatTime(first.time)} (was ${formatTime(record)})`];
}

function prizeLines(list) {
  return [
    ...overallPrizes(list).map((row) => `Place ${row.place}: ${row.name}`),
    ...categoryPrizes(list).map(([category, rows]) => (
      `${category}: ${rows.map((row) => row.name).join(', ')}`
    )),
  ];
}

function decisionLine({ nr, bib, kind, value, reason }) {
  const what = value ? `${kind} ${value}` : kind;
  return `${nr}. Bib ${bib}: ${what}, ${reason}`;
}

export function textReport(race, results) {
  const { lists, others } = results;
  const lines = [`${race.name} ${race.year}`, ...numbers(results)];
  for (const sex of ['F', 'M']) {
    if (lists[sex].length === 0) continue;
    lines.push(...heading(TITLES[sex]), ...listLines(lists[sex]));
    lines.push(...recordLines(lists[sex], race.records[sex]));
  }
  if (others.length > 0) {
    lines.push(...heading('Without a place'));
    for (const { status, bib, name, note } of others) {
      lines.push(`${status}  ${String(bib).padStart(4)}  ${name}${note ? `, ${note}` : ''}`);
    }
  }
  for (const sex of ['F', 'M']) {
    if (lists[sex].length === 0) continue;
    lines.push(...heading(`Prizes, ${TITLES[sex].toLowerCase()}`), ...prizeLines(lists[sex]));
  }
  if (race.decisions.length > 0) {
    lines.push(...heading('Jury'), ...race.decisions.map(decisionLine));
  }
  return `${lines.join('\n')}\n`;
}
