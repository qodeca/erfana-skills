# Proper CSV parsing

`src/import.js` splits lines on newlines and fields on commas, so customer names
like `"Smith, John"` break the import. Add a real parser.

Add `parseCsv(text)` to `src/csv.js`, returning an array of rows, each an array of
strings, following RFC 4180:

- Fields are separated by commas; records by `\n` or `\r\n`.
- A field in double quotes may contain commas, line breaks and doubled quotes
  (`""` stands for one `"`). Quotes inside an unquoted field are kept as they are.
- One line break at the very end of the text does not add an empty record.
- Empty fields are kept: `a,,b` gives `["a", "", "b"]`. An empty line in the
  middle is a record with one empty field.
- Empty text gives `[]`.
- A quoted field that is never closed throws `SyntaxError('Unterminated quoted field')`.

Then change `importCustomers(text)` in `src/import.js` to use it. Its behaviour is
otherwise unchanged: the first row is the header, and each further row becomes an
object keyed by the header names.
