import { formatTime } from './srt.mjs';

export function statsReport(cues) {
  const end = cues.reduce((latest, cue) => Math.max(latest, cue.end), 0);
  const shown = cues.reduce((sum, cue) => sum + cue.end - cue.start, 0);
  return [
    `cues: ${cues.length}`,
    `ends at: ${formatTime(end)}`,
    `shown for: ${formatTime(shown)}`,
    '',
  ].join('\n');
}
