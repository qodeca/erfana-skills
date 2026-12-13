# CSV import breaks on quoted fields

## Summary

Customer names such as "Smith, Jones & Co" are exported in double quotes because they contain a comma. The importer splits them into two fields, so every column after the name shifts by one and the totals are wrong.

## Done when

Reports with quoted fields import with the right columns.

## For AI agents

### Acceptance criteria

1. `parseCsvLine` follows the usual CSV quoting rules: a field wrapped in double quotes may contain commas, and two double quotes inside a quoted field stand for one literal double quote. The surrounding quotes are not part of the value.
2. Unquoted fields, empty fields and a trailing comma (which ends with an empty field) work as today.
3. A line with a quoted field that is never closed throws an `Error` whose message contains "unclosed quote".
4. Examples:
   - `a,"b,c",d` gives `["a", "b,c", "d"]`
   - `"say ""hi""",x` gives `["say \"hi\"", "x"]`
   - `a,,b` gives `["a", "", "b"]`

### Verification

npm test

### Out of scope

- Line breaks inside quoted fields.
- Other separators such as semicolons or tabs.
