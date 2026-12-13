// Reads the files of the festival folder and collects the mistakes in them.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './csv.js';
import { CATEGORIES, MAX_PART, MAX_PENALTY, MIN_JUDGES, PARTS } from './rules.js';

const HEADERS = {
  'choirs.csv': ['id', 'name', 'town', 'category', 'singers'],
  'judges.csv': ['id', 'name'],
  'conflicts.csv': ['judge', 'choir'],
  'scores.csv': ['choir', 'judge', ...PARTS],
  'penalties.csv': ['choir', 'reason', 'points'],
  'votes.csv': ['ticket', 'choir'],
};

// Returns half points, or null if the text is not a number of that kind.
export function parseHalves(text, min, max) {
  const match = /^(0|[1-9][0-9]?)(?:[.,](5))?$/.exec(text);
  if (!match) return null;
  const halves = Number(match[1]) * 2 + (match[2] === '5' ? 1 : 0);
  return halves >= min && halves <= max ? halves : null;
}

// One reader for each file. It gets the fields by name, the data so far and
// a function that records a mistake.
const READERS = {
  'choirs.csv': (row, data, mistake) => {
    if (!checkId(row.id, data.choirs, mistake)) return;
    if (!CATEGORIES.includes(row.category)) mistake(`unknown category: ${row.category}`);
    if (!/^[1-9][0-9]*$/.test(row.singers)) mistake(`wrong number of singers: ${row.singers}`);
    data.choirs.set(row.id, {
      ...row, singers: Number(row.singers), scores: new Map(), conflicts: new Set(), penalties: [],
    });
  },
  'judges.csv': (row, data, mistake) => {
    if (!checkId(row.id, data.judges, mistake)) return;
    data.judges.set(row.id, { ...row, number: data.judges.size + 1 });
  },
  'conflicts.csv': (row, data, mistake) => {
    if (known(row, data, mistake)) data.choirs.get(row.choir).conflicts.add(row.judge);
  },
  'scores.csv': (row, data, mistake, note) => {
    const score = {};
    for (const part of PARTS) {
      score[part] = parseHalves(row[part], 0, MAX_PART);
      if (score[part] === null) mistake(`wrong number for ${part}: ${row[part]}`);
    }
    if (!known(row, data, mistake)) return;
    const choir = data.choirs.get(row.choir);
    if (choir.scores.has(row.judge)) {
      mistake(`second score of ${row.judge} for ${row.choir}`);
      return;
    }
    choir.scores.set(row.judge, score);
    if (choir.conflicts.has(row.judge)) {
      note(`the score of ${row.judge} for ${row.choir} does not count because of a conflict`);
    }
  },
  'penalties.csv': (row, data, mistake) => {
    const halves = parseHalves(row.points, 1, MAX_PENALTY);
    if (halves === null) mistake(`wrong number for points: ${row.points}`);
    if (known(row, data, mistake)) {
      data.choirs.get(row.choir).penalties.push({ reason: row.reason, halves });
    }
  },
  'votes.csv': (row, data, mistake) => {
    if (known(row, data, mistake)) data.votes.push(row);
  },
};

function checkId(id, map, mistake) {
  if (!/^[A-Z0-9]+$/.test(id)) {
    mistake(`an id has only capital letters and digits: ${id}`);
    return false;
  }
  if (map.has(id)) {
    mistake(`${id} appears twice`);
    return false;
  }
  return true;
}

// True if the choir and the judge of a line exist.
function known(row, data, mistake) {
  let result = true;
  if (!data.choirs.has(row.choir)) {
    mistake(`unknown choir: ${row.choir}`);
    result = false;
  }
  if (row.judge !== undefined && !data.judges.has(row.judge)) {
    mistake(`unknown judge: ${row.judge}`);
    result = false;
  }
  return result;
}

function readText(folder, file) {
  try {
    return readFileSync(join(folder, file), 'utf8');
  } catch {
    return null;
  }
}

function readFile(folder, file, data, mistakes, notes) {
  const text = readText(folder, file);
  if (text === null) {
    mistakes.push(`${file}: the file is missing or cannot be read`);
    return;
  }
  const header = HEADERS[file];
  const [first, ...records] = parseCsv(text);
  if (first?.fields?.join('\n') !== header.join('\n')) {
    mistakes.push(`${file}, line ${first?.line ?? 1}: the header must be ${header.join(',')}`);
    return;
  }
  for (const { line, fields } of records) {
    const mistake = (message) => mistakes.push(`${file}, line ${line}: ${message}`);
    const note = (message) => notes.push(`${file}, line ${line}: ${message}`);
    if (!fields) {
      mistake('the quotes do not match');
    } else if (fields.length !== header.length) {
      mistake(`${fields.length} fields, expected ${header.length}`);
    } else if (fields.includes('')) {
      mistake(`${header[fields.indexOf('')]} is missing`);
    } else {
      const row = Object.fromEntries(header.map((name, index) => [name, fields[index]]));
      READERS[file](row, data, mistake, note);
    }
  }
}

// The judges whose scores are valid for a choir, in the order of judges.csv.
export function validJudges(choir, judges) {
  return [...judges.values()].filter((judge) => !choir.conflicts.has(judge.id));
}

export function didSing(choir) {
  return choir.scores.size > 0;
}

function checkComplete(data, mistakes) {
  for (const choir of data.choirs.values()) {
    const judges = validJudges(choir, data.judges);
    if (judges.length < MIN_JUDGES) {
      mistakes.push(`conflicts.csv: only ${judges.length} judges without a conflict for ${choir.id}`);
    }
    if (!didSing(choir)) continue;
    for (const judge of judges.filter(({ id }) => !choir.scores.has(id))) {
      mistakes.push(`scores.csv: the score of ${judge.id} for ${choir.id} is missing`);
    }
  }
}

// Returns { choirs, judges, votes, mistakes, notes }. The data can only be
// used if there are no mistakes.
export function loadFestival(folder) {
  const data = { choirs: new Map(), judges: new Map(), votes: [] };
  const mistakes = [];
  const notes = [];
  for (const file of Object.keys(HEADERS)) readFile(folder, file, data, mistakes, notes);
  checkComplete(data, mistakes);
  return { ...data, mistakes, notes };
}
