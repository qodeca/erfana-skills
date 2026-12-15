# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | app/accounts.py:14 | `digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)` | Passwords are stored as a plain SHA-256 hash without a salt, so equal passwords give equal hashes and a leaked table can be cracked with precomputed tables. | Use a salted, slow key-derivation function. |
| F2 | medium | app/accounts.py:21 | `return candidate == stored` | The stored hash is compared with `==`, but the README requires this comparison to use `hmac.compare_digest`; `hmac` is imported but never used. | Compare with `hmac.compare_digest`. |
| F3 | high | app/accounts.py:34 | `return email.strip()` | `normalise_email` keeps the letter case, and `UserStore.create_user` uses its result as the uniqueness key. `Ana@Example.com` and `ana@example.com` become two separate accounts, which the README forbids. | Lower-case the address in `normalise_email`. |
| F4 | high | app/accounts.py:24 | `def validate_signup(email, password):` | `validate_signup` checks only the email format. A one-character or empty password is accepted at sign-up. | Reject passwords shorter than 12 characters. |
