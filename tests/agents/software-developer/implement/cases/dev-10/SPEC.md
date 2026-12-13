# Roman numerals

Add to `src/roman.js`:

- `toRoman(n)` - `n` is an integer from 1 to 3999; returns the standard upper-case
  Roman numeral using subtractive forms (`IV`, `IX`, `XL`, `XC`, `CD`, `CM`).
  Anything else throws a `RangeError`.
- `fromRoman(text)` - the inverse. Only the standard form is accepted: a string
  is valid exactly when `toRoman` of its value gives back the same string. Lower
  case, `IIII`, `VX`, `IC`, empty strings and non-strings throw a `TypeError`.

Then make `chapterLabel(n, style)` in `src/labels.js` support `style === 'roman'`
(`Chapter XIV`).
