// Sorting and joining that is the same in all outputs.

export function compareText(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function byId(a, b) {
  return compareText(a.id, b.id);
}

// "A", "A and B", "A, B and C"
export function joinNames(names) {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
