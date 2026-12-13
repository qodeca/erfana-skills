#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseSrt } from './lib/srt.mjs';
import { statsReport } from './lib/stats.mjs';

const USAGE = 'usage: node subs.mjs stats FILE';

class UsageError extends Error {}

function run([command, file, ...rest]) {
  if (command !== 'stats' || !file || rest.length > 0) throw new UsageError(USAGE);
  process.stdout.write(statsReport(parseSrt(readFileSync(file, 'utf8'))));
}

try {
  run(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 2;
}
