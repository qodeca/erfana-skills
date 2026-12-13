import { SECOND } from './clock.js';

const SAME_PASSAGE = 60 * SECOND;

// Rule 2: turns the reads of one runner into passages. Returns a map from the
// point to the times of its passages, in order.
export function findPassages(reads) {
  const passages = new Map();
  for (const { point, time } of [...reads].sort((a, b) => a.time - b.time)) {
    const times = passages.get(point) ?? [];
    if (times.length === 0 || time - times.at(-1) >= SAME_PASSAGE) times.push(time);
    passages.set(point, times);
  }
  return passages;
}

// Rules 1 and 3: the time at each step of the course, null where there is none.
// The first one is the runner's own start, which is never before the gun. The
// start mat is not used for any other step.
export function followCourse(course, passages, gun) {
  const seen = new Map();
  return course.map(({ point }, i) => {
    if (i === 0) return Math.max(gun, passages.get(point)?.at(-1) ?? gun);
    if (point === course[0].point) return null;
    const nth = seen.get(point) ?? 0;
    seen.set(point, nth + 1);
    return passages.get(point)?.[nth] ?? null;
  });
}
