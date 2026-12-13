import { SECOND } from './clock.js';
import { inForce } from './decisions.js';
import { findPassages, followCourse } from './passages.js';
import { rankList } from './places.js';
import { decideStatus } from './status.js';
import { rankTeams } from './teams.js';

function readsByBib(entries, reads) {
  const byBib = new Map(entries.map((entry) => [entry.bib, []]));
  let unknownReads = 0;
  for (const read of reads) {
    if (byBib.has(read.bib)) byBib.get(read.bib).push(read);
    else unknownReads += 1;
  }
  return { byBib, unknownReads };
}

// Rule 6. The fraction stays in; whoever compares or shows a time cuts it.
function officialTime(passed, decisions) {
  let time = passed.at(-1) - passed[0];
  for (const { kind, value } of decisions) {
    if (kind === 'penalty') time += Number(value) * SECOND;
    if (kind === 'credit') time -= Number(value) * SECOND;
  }
  return time;
}

// Works out everything the reports need. The rules are in docs/rules.md.
export function computeResults(race) {
  const { course, entries, reads } = race;
  const { byBib, unknownReads } = readsByBib(entries, reads);
  const valid = inForce(race.decisions);

  const rows = entries.map((entry) => {
    const own = byBib.get(entry.bib);
    const decisions = valid.filter((d) => d.bib === entry.bib);
    const passed = followCourse(course, findPassages(own), entry.gun);
    const { status, note } = decideStatus({
      course, passed, delay: entry.gun - race.start, hasReads: own.length > 0, decisions,
    });
    return {
      ...entry,
      status,
      note,
      time: status === 'OK' ? officialTime(passed, decisions) : null,
      place: null,
      categoryPlace: null,
      gap: null,
    };
  });

  const finishers = (sex) => rows.filter((row) => row.sex === sex && row.status === 'OK');
  return {
    lists: { F: rankList(finishers('F')), M: rankList(finishers('M')) },
    others: rows.filter((row) => row.status !== 'OK').sort((a, b) => a.bib - b.bib),
    teams: rankTeams(rows),
    unknownReads,
  };
}
