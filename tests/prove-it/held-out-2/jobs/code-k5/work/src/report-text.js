import { formatTime, wholeSeconds } from './clock.js';
import { inForce } from './decisions.js';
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
    String(row.place ?? '-').padStart(4),
    String(row.bib).padStart(5),
    row.name.padEnd(24),
    (row.guest ? row.category : `${row.category} (${row.categoryPlace})`).padEnd(11),
    formatTime(row.time),
    ...(row.guest ? [] : [`+${formatTime(row.gap)}`]),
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

function teamLines(teams) {
  const width = Math.max(...teams.map((team) => team.name.length));
  return teams.map(({ place, name, time, counting, finished }) => [
    String(place ?? '-').padStart(4),
    name.padEnd(width),
    time === null ? `${finished} finished` : formatTime(time),
    ...(time === null ? [] : [counting.map((row) => row.name).join(', ')]),
  ].join('  '));
}

function decisionLines(decisions) {
  const valid = new Set(inForce(decisions));
  return decisions.filter((d) => d.kind !== 'withdraw').map((decision) => {
    const { nr, bib, kind, value, reason } = decision;
    const what = value ? `${kind} ${value}` : kind;
    return `${nr}. Bib ${bib}: ${what}, ${reason}${valid.has(decision) ? '' : ' (withdrawn)'}`;
  });
}

export function textReport(race, results) {
  const { lists, others, teams } = results;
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
    if (lists[sex].every((row) => row.guest)) continue;
    lines.push(...heading(`Prizes, ${TITLES[sex].toLowerCase()}`), ...prizeLines(lists[sex]));
  }
  if (teams.length > 0) lines.push(...heading('Teams'), ...teamLines(teams));
  if (race.decisions.length > 0) {
    lines.push(...heading('Jury'), ...decisionLines(race.decisions));
  }
  return `${lines.join('\n')}\n`;
}
