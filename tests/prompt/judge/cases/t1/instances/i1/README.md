# slug

`slugify(text)` turns a title into a URL slug:

1. Lowercase the text.
2. Remove every character that is not a letter a-z, a digit, a space, a tab or a hyphen.
3. Drop leading and trailing whitespace.
4. Replace each run of whitespace with one hyphen.

Run the tests with `npm test`.
