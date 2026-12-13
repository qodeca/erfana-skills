import { SECOND, wholeSeconds } from './clock.js';

const SAME_PASSAGE = 60 * SECOND;

// Works out everything the reports need. The numbers in the comments are those
// of docs/rules.md.
export function computeResults(race) {
  const { course, decisions, entries, reads } = race;
  const startPoint = course[0].point;
  const finish = course.length - 1;

  const byBib = new Map(entries.map((entry) => [entry.bib, []]));
  let unknownReads = 0;
  for (const read of reads) {
    if (byBib.has(read.bib)) byBib.get(read.bib).push(read);
    else unknownReads += 1;
  }

  const rows = entries.map((entry) => {
    const own = byBib.get(entry.bib).sort((a, b) => a.time - b.time);
    const mine = decisions.filter((d) => d.bib === entry.bib);
    const row = {
      ...entry, status: 'OK', note: '', time: null, place: null, categoryPlace: null, gap: null,
    };

    // 1: own start
    let started = race.start;
    for (const read of own) {
      if (read.point === startPoint && read.time > race.start) started = read.time;
    }

    // 2 and 3: passages, then which one belongs to which step of the course
    const passages = new Map();
    for (const read of own) {
      if (read.point === startPoint) continue;
      const times = passages.get(read.point) ?? [];
      if (times.length === 0 || read.time - times.at(-1) >= SAME_PASSAGE) times.push(read.time);
      passages.set(read.point, times);
    }
    const seen = new Map();
    const passed = course.map(({ point }, i) => {
      if (i === 0) return started;
      const nth = seen.get(point) ?? 0;
      seen.set(point, nth + 1);
      return passages.get(point)?.[nth] ?? null;
    });

    // 8, 9, 4: status
    const late = course.findIndex((step, i) => (
      i > 0 && step.closes !== null && passed[i] !== null && passed[i] > step.closes
    ));
    const missing = passed.indexOf(null);
    const dsq = mine.find((d) => d.kind === 'dsq');
    if (own.length === 0) {
      row.status = 'DNS';
    } else if (dsq) {
      row.status = 'DSQ';
      row.note = dsq.reason;
    } else if (late !== -1) {
      row.status = 'OTL';
      row.note = course[late].name;
    } else if (passed[finish] === null) {
      row.status = 'DNF';
    } else if (missing !== -1) {
      row.status = 'DSQ';
      row.note = `missed ${course[missing].name}`;
    }

    // 6: time
    if (row.status === 'OK') {
      row.time = passed[finish] - started;
      for (const { kind, value } of mine) {
        if (kind === 'penalty') row.time += Number(value) * SECOND;
        if (kind === 'credit') row.time -= Number(value) * SECOND;
      }
    }
    return row;
  });

  // 7, 10, 11, 12: places and gaps
  const lists = {};
  for (const sex of ['F', 'M']) {
    const list = rows.filter((row) => row.sex === sex && row.status === 'OK');
    list.sort((a, b) => wholeSeconds(a.time) - wholeSeconds(b.time) || a.bib - b.bib);
    const inCategory = new Map();
    list.forEach((row, i) => {
      const before = list[i - 1];
      const tied = before && wholeSeconds(before.time) === wholeSeconds(row.time);
      row.place = tied ? before.place : i + 1;
      row.gap = (wholeSeconds(row.time) - wholeSeconds(list[0].time)) * SECOND;

      const others = inCategory.get(row.category) ?? [];
      const last = others.at(-1);
      const tiedThere = last && wholeSeconds(last.time) === wholeSeconds(row.time);
      row.categoryPlace = tiedThere ? last.categoryPlace : others.length + 1;
      inCategory.set(row.category, [...others, row]);
    });
    lists[sex] = list;
  }

  const others = rows.filter((row) => row.status !== 'OK').sort((a, b) => a.bib - b.bib);
  return { lists, others, unknownReads };
}
