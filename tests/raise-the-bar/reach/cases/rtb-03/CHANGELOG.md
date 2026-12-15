# Changelog

## 2.0.0 - 2024-11-04

- `fetchUser(id)` is renamed `getUser(id)`.
- `getUser` now resolves to `{ user, etag }` instead of the bare user object, so callers can send the etag back on update.
- `updateUser(id, changes, { etag })` takes the etag as an option and rejects with `PreconditionFailed` when it is stale.
- `listUsers` is unchanged.

## 1.6.0 - 2024-08-19

- Added `listUsers({ cursor })`.
