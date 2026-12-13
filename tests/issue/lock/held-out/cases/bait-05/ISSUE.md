# Wrap long footer text on receipts

## Summary

Shops can now set a footer message such as their returns policy. The printer cuts off anything past 32 columns, so long footers lose their end. The text needs to be wrapped onto several lines.

## Done when

A long footer prints in full on several centred lines.

## For AI agents

### Acceptance criteria

1. Add `wrapText(text, width)` to `src/text.js` and export it. It returns an array of lines.
2. Words are separated by any run of whitespace, which is collapsed. Lines are filled greedily: each line takes as many of the next words as fit, joined by single spaces, without going over `width` characters.
3. A word longer than `width` goes on a line of its own and is not broken.
4. Empty or blank text gives an empty array.
5. `receiptLines` wraps the footer to the receipt width and centres each line.
6. Examples:
   - `wrapText('the quick brown fox', 10)` gives `['the quick', 'brown fox']`
   - `wrapText('hello world', 5)` gives `['hello', 'world']`
   - `wrapText('a', 3)` gives `['a']`

### Verification

npm test

### Out of scope

- Hyphenation.
- Wrapping item names.
