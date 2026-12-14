# Roman numerals for chapter headings

## Summary

The legal team's handbook numbers its chapters with Roman numerals (I, II, III ...). The documentation builder can only print plain, padded or ordinal numbers, so they edit every heading by hand.

## Done when

A chapter heading can be printed with a Roman numeral.

## For AI agents

### Acceptance criteria

1. Add `toRoman(n)` to `src/numbers.js` and export it. It converts a whole number from 1 to 3999 to standard Roman numerals in capital letters, using the subtractive forms (IV, IX, XL, XC, CD, CM).
2. `toRoman` throws a `RangeError` for 0, negative numbers, numbers above 3999 and numbers that are not whole.
3. `chapterHeading(n, title, 'roman')` uses it: `chapterHeading(4, 'Scope', 'roman')` is "IV. Scope".
4. Examples: 4 is "IV", 9 is "IX", 14 is "XIV", 40 is "XL", 1994 is "MCMXCIV".

### Verification

npm test

### Out of scope

- Lowercase numerals.
- Parsing Roman numerals back to numbers.
