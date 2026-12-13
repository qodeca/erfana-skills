# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | records.js:12 | `return values.includes(NaN)` | `includes` compares with `===`, and `NaN === NaN` is false, so `hasMissing([1, NaN])` returns `false` and failed readings go unnoticed. | Use `values.some(Number.isNaN)`. |
| F2 | critical | records.js:8 | `return typeof record === 'object' ? record.id : null` | `typeof null` is `'object'`, so for a deleted record `getId(null)` reads `null.id` and throws `TypeError` instead of returning `null`. | Check `record !== null` as well. |
