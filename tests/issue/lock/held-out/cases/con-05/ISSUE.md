# Allow dots in usernames

## Summary

Many people sign up with usernames like "john.doe", the same as their email address, and are told the name is invalid. Support has asked us to allow dots, with the usual limits so names stay readable.

## Done when

"john.doe" can sign up, and names such as ".john" or "john..doe" still cannot.

## For AI agents

### Acceptance criteria

1. A username may contain dots, each with an allowed character (a lowercase letter, digit or underscore) on both sides: "john.doe" and "a.b.c" are valid.
2. A dot at the start or the end, or two dots in a row, makes the username invalid: ".john", "john." and "john..doe" are invalid.
3. Every other rule stays as it is: 3 to 20 characters (dots count), lowercase letters, digits and underscores only.
4. `checkSignup` accepts and rejects usernames by the same rules.

### Verification

npm test

### Out of scope

- Hyphens or other new characters.
- Case-insensitive usernames.
