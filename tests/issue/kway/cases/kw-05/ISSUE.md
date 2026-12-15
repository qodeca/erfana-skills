# Read and set values by JSON Pointer

## Summary

Configuration patches are applied with hand-written property paths that break on keys containing a slash or a tilde, and quietly write to the wrong place. The pointer helpers can already build pointers; they also need to read and set a value by pointer, following RFC 6901, so patches land where they say.

## Done when

The pointer helpers can read a value from a document by JSON Pointer and set a value at a pointer.

## For AI agents

### Acceptance criteria

1. Add `get(doc, pointer)` and `set(doc, pointer, value)` to `src/pointer.js` and export them.
2. The pointer `''` refers to the whole document: `get(doc, '')` returns `doc`, and `set(doc, '', value)` returns `value` without changing `doc`. Any other pointer must start with `/`, otherwise both functions throw a `SyntaxError`.
3. Each reference token is decoded by replacing `~1` with `/` first and then `~0` with `~`, so `~01` decodes to `~1`. A `~` followed by anything other than `0` or `1`, or at the end of a token, makes both functions throw a `SyntaxError`.
4. On an object, a token names an own property; inherited properties such as `toString` do not count. On an array, a token must be `0` or digits without a leading zero, or `-`; any other token (`01`, `1.5`, `x`) on an array makes both functions throw a `SyntaxError`.
5. `get` returns `undefined` when a property is missing, an array index is not less than the length, the token is `-` on an array, or a step reaches a value that is not an object or an array (including `null`).
6. `set` changes `doc` in place and returns `doc`. The value the pointer without its last token refers to must exist and be an object or an array, otherwise `set` throws an `Error`.
7. When the last step is on an object, `set` creates or replaces that own property. When it is on an array, an index below the length replaces the element, an index equal to the length or the token `-` appends, and an index above the length throws a `RangeError`.
8. Examples: `get({ a: { 'b/c': 1 } }, '/a/b~1c')` is 1; `get({ '~1': 2 }, '/~01')` is 2; `set({ list: [1] }, '/list/-', 2)` returns `{ list: [1, 2] }`.

### Verification

npm test

### Out of scope

- JSON Patch operations (add, remove, move) and URI fragment pointers (`#/a`).
