# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | codes.js:8 | `return text.split(',').map(s => s.trim()).map(parseInt)` | `map` passes the index as the second argument, which `parseInt` takes as the radix, so `parseList('1, 2, 3')` returns `[1, NaN, NaN]`. | Use `.map(s => parseInt(s, 10))` or `.map(Number)`. |
| F2 | high | codes.js:12 | `return parseInt(s)` | Without a radix, `parseInt` reads a leading zero as octal, so `parseCode('08')` returns 0 and code 8 is booked as code 0. | Pass 10 as the radix. |
