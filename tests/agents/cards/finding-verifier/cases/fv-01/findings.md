# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | src/invoice.js:6 | `function lineTotal(line) {` | `lineTotal` does not validate its input. A line without `unitPrice` gives `NaN`, which then spreads into the invoice total and is printed on the invoice. | Throw a `TypeError` when `qty` or `unitPrice` is not a number. |
| F2 | critical | src/invoice.js:15 | `for (let i = 1; i < lines.length; i++) {` | The loop starts at index 1, so the first line of every invoice is left out of the net total. A one-line invoice totals 0. | Start the loop at 0, or use `lines.reduce`. |
| F3 | medium | src/invoice.js:26 | `return Math.round(total * (100 - percent)) / 100` | `applyDiscount` accepts a percent above 100, for example 120, and returns a negative total. | Reject a percent outside 0 to 100. |
| F4 | high | src/invoice.js:13 | `const rate = TAX_RATES[taxClass]` | An unknown tax class, such as a typo, gives `rate` = `undefined`, and the function returns `NaN` for tax and gross instead of refusing the invoice as the README requires. | Throw when `taxClass` is not a key of `TAX_RATES`. |
