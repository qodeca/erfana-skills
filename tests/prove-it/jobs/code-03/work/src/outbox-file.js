import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

// What has to survive a restart.
function toRecord(event) {
  const { id, orderId, partnerId, type, body, headers, state, nextAt } = event;
  return { id, orderId, partnerId, type, body, headers, state, nextAt };
}

export function readEvents(file) {
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')).map((record) => ({ attempts: 0, ...record }));
}

// Writes a new file and swaps it in, so a crash never leaves half a file.
export function writeEvents(file, events) {
  const next = `${file}.next`;
  writeFileSync(next, JSON.stringify(events.map(toRecord), null, 2));
  renameSync(next, file);
}
