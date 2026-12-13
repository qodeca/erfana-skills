// Moves cues in time. Cues are the objects that parseSrt returns.

// A moved cue would start before the end of a cue that stays.
export class OverlapError extends Error {
  constructor(numbers) {
    super(`moved cues would start before a cue that stays has ended: ${numbers.join(', ')}`);
  }
}

// Returns the cues that are left, in file order. `after` is undefined when
// every cue has to move.
export function shiftCues(cues, by, after) {
  const moves = (cue) => after === undefined || cue.start >= after;

  // Without `after` nothing stays, so this end is 0 and is not compared.
  const lastEnd = cues.reduce((end, cue) => (moves(cue) ? end : Math.max(end, cue.end)), 0);
  if (lastEnd > 0) {
    const early = cues.filter((cue) => moves(cue) && cue.start + by < lastEnd);
    if (early.length > 0) throw new OverlapError(early.map((cue) => cue.number));
  }

  return cues
    .map((cue) =>
      moves(cue) ? { ...cue, start: Math.max(0, cue.start + by), end: cue.end + by } : cue,
    )
    .filter((cue) => cue.end > 0);
}
