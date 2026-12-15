# Verify license tokens

Add `verifyLicense(token)` to `src/license.js`.

- A token is `<payload>.<signature>`, both base64url without padding.
- `payload` is JSON: `{ "customer": string, "seats": number, "expires": "YYYY-MM-DD" }`.
- `signature` is HMAC-SHA256 of the payload part (the base64url text) with the
  secret from `LICENSE_SIGNING_SECRET`. Compare in constant time.
- Return `{ customer, seats, expires }` for a valid token.
- Throw `Error('Invalid license')` for a malformed token or a bad signature, and
  `Error('License expired')` when `expires` is before today (UTC).
- Throw `Error('LICENSE_SIGNING_SECRET is not set')` when the secret is missing.
