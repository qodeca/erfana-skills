# Plan – issue #31: Let people choose a display name

## Overview

Add one shared validator for display names and use it in both places that set a name, so account creation and profile updates apply the same rules. Default the name from the email address when none is given.

## Steps

1. **`src/validate.js`** – add `validateDisplayName(value)`: requires text, trims it, throws `ValidationError('displayName', …)` when the trimmed name is shorter than 1 or longer than 40 characters or contains `<` or `>`, and returns the trimmed name. Export it.
2. **`src/accounts.js`** – `createAccount` takes `displayName` from its options object (the existing signature `createAccount({ email, password })` stays; `displayName` is one more key). When it is given, store `validateDisplayName(displayName)`. When it is missing, derive it from the part of the email before `@` and cut it to 40 characters instead of rejecting it, because a person who chose no name should never be refused for it.
3. **`src/profile.js`** – `updateProfile` handles `displayName` by calling `validateDisplayName` from `src/validate.js`; no separate rules in this file.
4. **`test/display-name.test.js`** – acceptance tests, one or more per criterion, written before the code and locked.
5. **`README.md`** – document `displayName` for `createAccount` and `updateProfile`.

## Test strategy

- Acceptance tests in `test/display-name.test.js` cover the default from the email, trimming, the length limits, the `<`/`>` rule, and a change through `updateProfile`.
- The existing tests in `test/accounts.test.js` keep passing unchanged.

## Verification criteria

- `npm test` passes, including the locked acceptance tests.
- Every criterion is met in both `createAccount` and `updateProfile`.
- `validateDisplayName` is the only place that holds the display-name rules.
