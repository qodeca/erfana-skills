#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { OverlapError, shiftCues } from './lib/shift.mjs';
import { formatSrt, parseSrt, parseTime } from './lib/srt.mjs';
import { statsReport } from './lib/stats.mjs';

const USAGE = `usage: node subs.mjs stats FILE
       node subs.mjs shift FILE --by MS [--after TIME]`;

class UsageError extends Error {}

// Not node:util parseArgs: it rejects a negative number after an option.
function shiftOptions(args) {
  const options = {};
  for (let at = 0; at < args.length; at += 2) {
    const [name, value] = args.slice(at, at + 2);
    if (!['--by', '--after'].includes(name) || value === undefined || name in options) {
      throw new UsageError(USAGE);
    }
    options[name] = value;
  }
  const by = Number(options['--by']);
  if (!/^[+-]?\d+$/.test(options['--by'] ?? '') || !Number.isSafeInteger(by)) {
    throw new UsageError(`--by needs a whole number of milliseconds\n${USAGE}`);
  }
  const after = options['--after'];
  return { by, after: after === undefined ? undefined : parseTime(after) };
}

function run([command, file, ...rest]) {
  if (command === 'stats' && file && rest.length === 0) {
    process.stdout.write(statsReport(parseSrt(readFileSync(file, 'utf8'))));
  } else if (command === 'shift' && file) {
    const { by, after } = shiftOptions(rest);
    const content = readFileSync(file, 'utf8');
    process.stdout.write(formatSrt(shiftCues(parseSrt(content), by, after), content));
  } else {
    throw new UsageError(USAGE);
  }
}

try {
  run(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = error instanceof OverlapError ? 1 : 2;
}
