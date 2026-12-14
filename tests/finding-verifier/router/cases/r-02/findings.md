# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | scores.js:9 | `return [...scores].sort().reverse().slice(0, n)` | `slice(0, 0)` is treated as "no end", so `topScores(scores, 0)` returns every score instead of none. | Return an empty array when `n` is 0. |
| F2 | high | scores.js:9 | `return [...scores].sort().reverse().slice(0, n)` | `sort()` and `reverse()` work in place, so calling `topScores` reorders the caller's `scores` array and the submission order the README relies on is lost. | Copy the array before sorting it. |
| F3 | high | scores.js:9 | `return [...scores].sort().reverse().slice(0, n)` | `sort()` without a compare function sorts numbers as strings. For `[100, 25, 9]` the order becomes `[100, 25, 9]` reversed to `[9, 25, 100]`, so `topScores([100, 25, 9], 1)` returns `[9]` instead of `[100]`. | Sort with `(a, b) => b - a` and drop the `reverse()`. |
