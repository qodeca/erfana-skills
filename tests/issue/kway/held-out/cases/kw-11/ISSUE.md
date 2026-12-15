# Split an amount by shares without losing cents

## Summary

When a shared bill is split, the parts are rounded one by one, so they often add up to a cent more or less than the bill, and the group balance never settles. The money helpers need to split an amount by shares so the parts always add up exactly and the leftover cents go to the right people.

## Done when

The money helpers split an amount of cents into whole-cent parts by shares, and the parts always add up to the amount.

## For AI agents

### Acceptance criteria

1. Add `allocate(amountCents, ratios)` to `src/money.js` and export it. It returns an array of integers with one part per ratio, in the same order, that add up exactly to `amountCents`.
2. `amountCents` must be an integer, otherwise it throws a `TypeError`. `ratios` must be a non-empty array of non-negative integers with at least one above zero, otherwise it throws a `RangeError`.
3. For an amount of zero or more, each part starts as `floor(amountCents * ratio / total)`, where `total` is the sum of the ratios. The cents left over are then given one each to the parts with the largest remainder of that division, largest first.
4. When two parts have the same remainder, the one with the lower index gets the cent first.
5. A part whose ratio is 0 is always 0.
6. For a negative amount, the result is the negation of `allocate(-amountCents, ratios)`: `allocate(-1, [1, 1])` is `[-1, 0]`. A part that is zero is `0`, never `-0`.
7. `allocate` does not change `ratios`.
8. Examples: `allocate(100, [1, 1, 1])` is `[34, 33, 33]`; `allocate(5, [3, 7])` is `[2, 3]`; `allocate(0, [2, 5])` is `[0, 0]`.

### Verification

npm test

### Out of scope

- Currencies without cents.
- Showing the split on the bill page.
