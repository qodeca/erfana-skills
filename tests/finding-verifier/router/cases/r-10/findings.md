# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | basket.js:9 | `return sum.toFixed(2)` | Floating-point sums leak into the display: `formatTotal([0.1, 0.2])` shows `0.30000000000000004` at checkout. | Sum in integer cents. |
| F2 | critical | basket.js:8 | `const sum = amounts.reduce((a, b) => a + b)` | `reduce` without a start value throws `TypeError: Reduce of empty array with no initial value` for an empty basket, so checkout crashes instead of showing `0.00`. | Pass 0 as the start value. |
| F3 | high | basket.js:9 | `return sum.toFixed(2)` | `toFixed` rounds the binary value, not the decimal one: `formatTotal([1.005])` shows `1.00`, where the README requires `1.01`. | Round in integer cents, for example `Math.round((sum + Number.EPSILON) * 100) / 100`, before formatting. |
