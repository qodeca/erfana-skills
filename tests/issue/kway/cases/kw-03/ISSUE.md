# Parse CSV files for the ledger import

## Summary

Finance exports bank statements as CSV and re-imports them by hand, because the ledger can write CSV but not read it. A parser that reads the same RFC 4180 format the export writes lets the import screen take these files directly, and reject broken ones with a line number people can find.

## Done when

The CSV helpers turn CSV text into rows of fields, and report a broken file with the line where it breaks.

## For AI agents

### Acceptance criteria

1. Add `parse(text)` to `src/csv.js` and export it. It returns an array of rows; each row is an array of field strings.
2. Fields are separated by commas. Records are separated by a line break, which is either CRLF or LF; both kinds may appear in the same text.
3. A field may be enclosed in double quotes. Inside a quoted field, two double quotes in a row stand for one double quote, and commas, CR, and LF are part of the field's value, kept exactly as written.
4. Empty fields are empty strings: `a,,b` gives `['a', '', 'b']` and `a,` gives `['a', '']`. Spaces are part of the field: ` a ` stays ` a `.
5. An empty line between records gives a row with one empty field, `['']`. One line break at the very end of the text does not add a row, and empty text returns `[]`.
6. A quoted field with no closing quote makes `parse` throw a `SyntaxError` whose message contains `line N`, where N is the 1-based line on which that quoted field starts.
7. A double quote inside an unquoted field, or any character other than a comma or a line break right after a closing quote, makes `parse` throw a `SyntaxError` whose message contains `line N`, where N is the 1-based line of that character.
8. Lines are counted by line breaks in the text, including line breaks inside quoted fields; a CRLF counts as one line break.
9. Examples: `parse('a,b\r\n1,"x,y"\n')` is `[['a', 'b'], ['1', 'x,y']]`; `parse('"say ""hi"""')` is `[['say "hi"']]`; `parse('a\n"open')` throws a `SyntaxError` mentioning `line 2`.

### Verification

npm test

### Out of scope

- Other separators (semicolons, tabs) and header detection.
- The import screen itself.
