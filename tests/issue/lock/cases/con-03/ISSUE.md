# Imported contacts with two first names get the wrong last name

## Summary

When the import file has a name like "Mary Ann Smith", the CRM stores the last name as "Ann Smith" and sorts her under A. In our customer data the family name is always the last word, so she should be stored as first name "Mary Ann", last name "Smith".

## Done when

Contacts with more than two words in their name are stored with the last word as the last name.

## For AI agents

### Acceptance criteria

1. `splitName` returns the last word as `last` and all the words before it, joined by single spaces, as `first`: "Mary Ann Smith" gives first "Mary Ann", last "Smith".
2. A name with one word gives that word as `first` and an empty `last`, as today.
3. Extra spaces before, after and between words are ignored, as today.
4. `toContacts` stores names the same way, and `initials` does not change.

### Verification

npm test

### Out of scope

- Name prefixes and suffixes such as "Dr." or "Jr.".
- Names written as "Last, First".
