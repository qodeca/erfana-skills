import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli.js';

// A library in a temporary folder. run(today, ...args) returns
// { code, out, err }; data() reads the data file.
export function library(t, data) {
  const folder = mkdtempSync(join(tmpdir(), 'tools-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = join(folder, 'library.json');
  if (data) writeFileSync(file, JSON.stringify(data));
  return {
    folder,
    data: () => JSON.parse(readFileSync(file, 'utf8')),
    run(today, ...args) {
      const out = [];
      const err = [];
      const code = main(['--data', file, '--today', today, ...args], {
        out: (text) => out.push(text),
        err: (text) => err.push(text),
      });
      return { code, out: out.join('\n'), err: err.join('\n') };
    },
  };
}
