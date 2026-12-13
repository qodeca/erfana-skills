// Rules 8 and 9, in the order in which they apply. `passed` has the time at
// each step of the course. `delay` is how much later than the first wave the
// runner's wave has started: all closing times move by that much (rule 19).
export function decideStatus({ course, passed, delay, hasReads, decisions }) {
  if (!hasReads) return { status: 'DNS', note: '' };

  const dsq = decisions.find((d) => d.kind === 'dsq');
  if (dsq) return { status: 'DSQ', note: dsq.reason };

  const late = course.find((step, i) => (
    i > 0 && step.closes !== null && passed[i] !== null && passed[i] > step.closes + delay
  ));
  if (late) return { status: 'OTL', note: late.name };

  if (passed.at(-1) === null) return { status: 'DNF', note: '' };

  const missing = passed.indexOf(null);
  if (missing !== -1) return { status: 'DSQ', note: `missed ${course[missing].name}` };

  return { status: 'OK', note: '' };
}
