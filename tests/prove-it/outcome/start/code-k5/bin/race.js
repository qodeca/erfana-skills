#!/usr/bin/env node
import { loadRace } from '../src/race.js';
import { computeResults } from '../src/results.js';
import { textReport } from '../src/report-text.js';
import { csvReport } from '../src/report-csv.js';

const USAGE = 'usage: race results <folder> [--csv]';

function main([command, folder, ...options]) {
  if (command !== 'results' || !folder) throw new Error(USAGE);
  const race = loadRace(folder);
  const results = computeResults(race);
  process.stdout.write(options.includes('--csv') ? csvReport(results) : textReport(race, results));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
