# Field-level change records

The audit log stores the whole record before and after each change, and auditors
cannot see what changed. Add `diff(before, after)` to `src/diff.js`.

Records are JSON-like: plain objects, arrays, strings, numbers, booleans and `null`.

- Returns an array of changes, sorted by `path` (plain string comparison).
- Plain objects are compared key by key, recursively. The path of a nested key is
  joined with dots: `address.city`.
- A key only in `after`: `{ path, type: 'added', to }`. A key only in `before`:
  `{ path, type: 'removed', from }`. A key in both with different values:
  `{ path, type: 'changed', from, to }`.
- Arrays are compared as whole values: if they are not deeply equal, the array's
  path is one `changed` entry. A change between an object and a non-object is also
  one `changed` entry at that path.
- Equal records give `[]`.

Then make `recordChange(log, id, before, after)` in `src/log.js` store
`{ id, at, changes }` instead of the two records, and skip the entry entirely when
there are no changes.
