#!/usr/bin/env node
import { importReads } from '../src/import-reads.js';
import { loadRace } from '../src/race.js';
import { computeResults } from '../src/results.js';
import { textReport } from '../src/report-text.js';
import { csvReport } from '../src/report-csv.js';

const USAGE = 'usage: race results <folder> [--csv] | race import <folder> <file>';

function showResults(folder, options) {
  const race = loadRace(folder);
  const results = computeResults(race);
  return options.includes('--csv') ? csvReport(results) : textReport(race, results);
}

function runImport(folder, file) {
  const { added, known, rejected } = importReads(folder, file);
  return `added ${added}, already there ${known}, rejected ${rejected}\n`;
}

function main([command, folder, ...rest]) {
  if (command === 'results' && folder) process.stdout.write(showResults(folder, rest));
  else if (command === 'import' && folder && rest[0]) process.stdout.write(runImport(folder, rest[0]));
  else throw new Error(USAGE);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
