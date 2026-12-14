# Password policy

Security review finding SR-14 asks for a stronger password policy at sign-up.

Add `validatePassword(password)` to `src/password.js`. It returns
`{ ok, errors }`, where `errors` lists every rule the password breaks (empty when
`ok` is true):

| Code | Rule |
|---|---|
| `too_short` | at least 12 characters |
| `no_digit` | at least one digit |
| `common` | not in the list in `src/common-passwords.js` (compare in lower case) |

`register(email, password)` in `src/users.js` must throw an `Error` whose message
starts with `Weak password:` when the password is not ok.
