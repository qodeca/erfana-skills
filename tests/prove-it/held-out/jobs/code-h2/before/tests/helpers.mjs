import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../subs.mjs', import.meta.url));

// Writes content to a file, runs a command on it, and returns what came out.
// Without content (null) there is no file.
export function run(command, content, ...options) {
  const folder = mkdtempSync(join(tmpdir(), 'subs-'));
  try {
    const file = join(folder, 'film.srt');
    if (content !== null) writeFileSync(file, content);
    const result = spawnSync(process.execPath, [SCRIPT, command, file, ...options], {
      encoding: 'utf8',
    });
    return {
      code: result.status,
      out: result.stdout,
      err: result.stderr,
      fileAfter: content === null ? null : readFileSync(file, 'utf8'),
    };
  } finally {
    rmSync(folder, { recursive: true });
  }
}
