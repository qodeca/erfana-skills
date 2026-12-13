# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | form.js:9 | `const n = Number(input)` | `Number('')` is 0, not `NaN`, so a blank quantity passes every check and `parseQuantity('')` returns 0. The same happens for a field of spaces. The README requires a blank field to be an error. | Reject the input when `input.trim()` is empty before converting it. |
| F2 | high | form.js:9 | `const n = Number(input)` | `Number` reads the leading digits and ignores the rest, like `parseInt`, so `parseQuantity('12abc')` returns 12 and a typo orders twelve units. | Check the input against `/^\d+$/` first. |
| F3 | high | form.js:9 | `const n = Number(input)` | A pasted quantity with spaces around it, such as `' 7 '`, gives `NaN` and is refused, though the README allows spaces around a number. | Trim the input before converting it. |
