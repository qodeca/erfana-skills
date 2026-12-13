import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

export function emptyData() {
  return { tools: [], members: [], loans: [], nextLoan: 1 };
}

export function load(file) {
  if (!existsSync(file)) return emptyData();
  return JSON.parse(readFileSync(file, 'utf8'));
}

// Writes a new file and swaps it in, so a crash never leaves half a file.
export function save(file, data) {
  const next = `${file}.next`;
  writeFileSync(next, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(next, file);
}
