# Query strings with repeated keys

Filters such as `?color=red&color=blue` lose all but the last value. Replace the
query helpers with versions that keep every value.

In `src/query.js`:

- `parseQuery(qs)` returns a plain object.
  - A leading `?` is ignored. Pairs are separated by `&`; empty pairs are skipped.
  - Keys and values are percent-decoded and `+` means a space. A malformed percent
    sequence (`%zz`, a lone `%`) is kept as written, never an error.
  - A pair without `=` has the value `''`. Only the first `=` separates key from value.
  - A key that appears once maps to a string; a repeated key maps to an array of its
    values in order.
- `stringifyQuery(obj)` returns the query string without `?`.
  - Keys in the object's order. An array value repeats the key once per element.
  - Keys and values are encoded with `encodeURIComponent`.
  - `undefined` values are skipped; `null` gives `key=`; numbers and booleans are
    converted with `String`.

`parseQuery(stringifyQuery(o))` must give back `o` for objects whose values are
strings or arrays of two or more strings.
