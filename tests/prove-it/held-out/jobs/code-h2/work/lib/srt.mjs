// Reading and writing of SRT subtitle files.

export class SrtError extends Error {}

const TIME = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/;
const TIMING = /^(\S+) --> (\S+)(.*)$/;

// "00:01:02,500" -> 62500
export function parseTime(text) {
  const match = TIME.exec(text);
  if (!match) throw new SrtError(`not a time: ${text}`);
  const [hours, minutes, seconds, ms] = match.slice(1).map(Number);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}

// 62500 -> "00:01:02,500"
export function formatTime(ms) {
  const pad = (value, size) => String(value).padStart(size, '0');
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const clock = [Math.floor(minutes / 60), minutes % 60, seconds % 60];
  return `${clock.map((part) => pad(part, 2)).join(':')},${pad(ms % 1000, 3)}`;
}

// Returns a list of { number, start, end, settings, text }, where start and end
// are milliseconds, settings is whatever follows the end time on the timing
// line, and text is a list of lines. Cues are separated by empty lines.
export function parseSrt(content) {
  const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/);
  const cues = [];
  let at = 0;
  for (;;) {
    while (at < lines.length && lines[at] === '') at += 1;
    if (at >= lines.length) return cues;
    const first = at;
    while (at < lines.length && lines[at] !== '') at += 1;
    const [number, timing = '', ...text] = lines.slice(first, at);
    const match = TIMING.exec(timing);
    if (!/^\d+$/.test(number) || !match) {
      throw new SrtError(`line ${first + 1}: expected a cue number and a timing line`);
    }
    const start = parseTime(match[1]);
    const end = parseTime(match[2]);
    if (end <= start) throw new SrtError(`cue ${number}: does not end after its start`);
    cues.push({ number, start, end, settings: match[3], text });
  }
}

// The opposite of parseSrt. Numbers the cues from 1, and keeps the line endings
// and the byte order mark of `original`, the content the cues were read from.
export function formatSrt(cues, original) {
  if (cues.length === 0) return '';
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  const mark = original.startsWith('\uFEFF') ? '\uFEFF' : '';
  const blocks = cues.map((cue, index) => {
    const timing = `${formatTime(cue.start)} --> ${formatTime(cue.end)}${cue.settings}`;
    return [index + 1, timing, ...cue.text, ''].join(newline);
  });
  return mark + blocks.join(newline);
}
