import {
  copyFileSync, existsSync, readFileSync, renameSync, writeFileSync,
} from 'node:fs';

const backupOf = (file) => `${file}.undo`;

export function loadMeet(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

// Writes a new file and swaps it in, so a crash never leaves half a meet.
function saveMeet(file, meet) {
  const next = `${file}.next`;
  writeFileSync(next, `${JSON.stringify(meet, null, 2)}\n`);
  renameSync(next, file);
}

// Runs one change on the meet, keeps the version from before it for undo, and
// returns what the change returns.
export function changeMeet(file, change) {
  copyFileSync(file, backupOf(file));
  const meet = loadMeet(file);
  const message = change(meet);
  saveMeet(file, meet);
  return message;
}

export function undoChange(file) {
  if (!existsSync(backupOf(file))) throw new Error('there is nothing to undo');
  renameSync(backupOf(file), file);
}
