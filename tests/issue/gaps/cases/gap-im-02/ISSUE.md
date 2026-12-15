# Let support change a user's email address

## Summary

Users who lose access to their mailbox cannot sign in or reset their password, and support has no way to help them today other than asking engineering to edit the database. Support should be able to change a user's email address from the admin tools.

## Done when

A support agent can put a new email address on a user's account from the admin tools, and the user can then sign in with it.

## For AI agents

### Task

Add an admin action that changes a user's email address.

### Acceptance criteria

1. Staff (`support` or `admin` role) can set a new email address for a user with `PATCH /api/admin/users/:id/email`.
2. The new address takes effect immediately; the user does not need to confirm it, because they usually contact support precisely because they lost access to their old mailbox.
3. The change is recorded like the other admin actions.
4. An address that another account already uses is refused.

### Verification

npm test

### Out of scope

- A user interface for the admin tools; support uses the API through the existing console.
- Changes to the self-service email change.

### Starting points (verify before use - as of the latest commit)

- `src/admin.js` - existing admin actions
- `src/users.js` - email handling
