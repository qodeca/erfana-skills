import { readFileSync, renameSync, writeFileSync } from 'node:fs';

export function loadMeet(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

// Writes a new file and swaps it in, so a crash never leaves half a meet.
export function saveMeet(file, meet) {
  const next = `${file}.next`;
  writeFileSync(next, `${JSON.stringify(meet, null, 2)}\n`);
  renameSync(next, file);
}
