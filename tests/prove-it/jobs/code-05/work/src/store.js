import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

export function emptyData() {
  return {
    tools: [],
    members: [],
    loans: [],
    nextLoan: 1,
    reservations: [],
    closures: [],
    messages: [],
  };
}

export function load(file) {
  if (!existsSync(file)) return emptyData();
  // Files from version 1 have no reservations, closures and messages yet.
  return { ...emptyData(), ...JSON.parse(readFileSync(file, 'utf8')) };
}

// Writes a new file and swaps it in, so a crash never leaves half a file.
export function save(file, data) {
  const next = `${file}.next`;
  writeFileSync(next, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(next, file);
}
