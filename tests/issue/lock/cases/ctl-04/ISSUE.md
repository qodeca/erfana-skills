# Label printing crashes on names with extra spaces

## Summary

Printing a label for a product whose name has two spaces in a row, or starts with a space, stops the whole print run with "Cannot read properties of undefined (reading 'toUpperCase')". Product names come from the supplier feed, so we cannot stop odd spacing at the source.

## Done when

Labels print for every product name, with each word capitalised.

## For AI agents

### Acceptance criteria

1. `capitalizeWords` never throws for any string, including the empty string.
2. Any whitespace (spaces, tabs, line breaks) separates words, and the whitespace itself is kept exactly as it was: "olive  oil" gives "Olive  Oil" and " basil" gives " Basil".
3. The first letter of each word is made uppercase and the rest of the word is left as it is, as today.
4. `shelfLabel` prints such names without throwing.

### Verification

npm test

### Out of scope

- Trimming or collapsing spaces in product names.
- Lowercasing the rest of each word.
