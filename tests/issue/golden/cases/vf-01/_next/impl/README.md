# accounts

User accounts and profiles.

- `createAccount({ email, password, displayName })` creates an account. `displayName` is optional; without it the name is the part of the email before `@`.
- `updateProfile(id, changes)` changes profile fields: `bio` (at most 160 characters) and `displayName`.

A display name is trimmed, must be 1 to 40 characters long, and must not contain `<` or `>`.

Run the tests with `npm test`.
