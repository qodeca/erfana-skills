# Let people choose a display name

## Summary

Comments and activity show people by their email address today, which is long and exposes the address to everyone in the workspace. People should be able to pick a short display name instead, and accounts that never choose one should still get a sensible name.

## Done when

Every account has a display name, people can set or change it, and broken or unsafe names are refused.

## For AI agents

### Acceptance criteria

1. `createAccount` accepts an optional `displayName`. When it is missing, the display name is the part of the email address before the `@`.
2. A display name is trimmed; after trimming it must be 1 to 40 characters long, otherwise a `ValidationError` is thrown.
3. `updateProfile` can change `displayName`, with the same rules as criteria 2 and 4.
4. A display name that contains `<` or `>` is rejected with a `ValidationError`.

### Verification

npm test

### Out of scope

- Making display names unique.
- Showing display names in the web app; the front-end team does that separately.
