# Parse query strings from shared search links

## Summary

Shared search links lose filters when they are opened: a filter chosen twice keeps only one value, a plus sign shows up in the search box, and a link with a broken percent sign shows an error page. The URL helpers can build query strings but not read them; they need a parser that reads what the search page and other sites produce, without failing on sloppy links.

## Done when

The URL helpers turn a query string into an object of filters, keeping repeated filters and surviving malformed escapes.

## For AI agents

### Acceptance criteria

1. Add `parse(qs)` to `src/query.js` and export it. It returns an object created with `Object.create(null)`, so a key such as `__proto__` or `constructor` is stored as an ordinary own key. Keys appear in the order they first occur (keys are expected to be non-numeric).
2. A leading `?` is ignored. Pairs are separated by `&`; empty pairs (from `&&`, or a leading or trailing `&`) are ignored.
3. A pair splits at its first `=`: `a=b=c` gives `a` the value `b=c`. A pair without `=` gives its key the value `''`.
4. In keys and values, `+` is decoded to a space first, and then percent escapes are decoded, so `%2B` gives a literal `+`.
5. Each maximal run of consecutive `%XX` escapes (X a hex digit) is decoded as UTF-8; a run that is not valid UTF-8 is kept exactly as written. A `%` not followed by two hex digits is kept as written.
6. A pair whose key is empty after decoding is ignored.
7. A key that occurs once has a string value. A key that occurs more than once has an array of its values in order. A key written with a `[]` suffix (`tag[]=a`) is stored without the suffix and always has an array value, even when it occurs once; `tag=a&tag[]=b` gives `tag` the value `['a', 'b']`.
8. Examples: `parse('?q=red+shoes&size=40&size=41')` gives `{ q: 'red shoes', size: ['40', '41'] }`; `parse('d=100%&x=%E2%82%AC')` gives `{ d: '100%', x: '€' }`.

### Verification

npm test

### Out of scope

- Nested keys such as `a[b]=c`.
- Changing `stringify`.
