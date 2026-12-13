// Times are whole milliseconds: since midnight for a time of day, otherwise a
// length of time.

export const SECOND = 1000;

// "9:05:07.25" -> milliseconds
export function parseClock(text) {
  const match = /^(\d{1,2}):([0-5]\d):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(text ?? '');
  if (!match) throw new Error(`not a time: ${text}`);
  const [, hours, minutes, seconds, fraction = ''] = match;
  return ((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * SECOND
    + Number(fraction.padEnd(3, '0'));
}

// Cuts to whole seconds, see rule 6.
export function wholeSeconds(time) {
  return Math.floor(time / SECOND);
}

// milliseconds -> "2:31:07"
export function formatTime(time) {
  const seconds = wholeSeconds(time);
  const two = (n) => String(n).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}
