// Exact scores. A fraction is { num, den } with whole numbers and den > 0.

export function fraction(num, den = 1) {
  return { num, den };
}

// Positive if a is larger, negative if b is larger, 0 if they are equal.
export function compare(a, b) {
  return a.num * b.den - b.num * a.den;
}

// Two decimals, with half a hundredth going up. Not for negative numbers.
export function format(value) {
  const hundredths = Math.floor((200 * value.num + value.den) / (2 * value.den));
  return `${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, '0')}`;
}

// Half points as people write them: 34 is "17", 35 is "17.5".
export function formatHalves(halves) {
  return String(halves / 2);
}
