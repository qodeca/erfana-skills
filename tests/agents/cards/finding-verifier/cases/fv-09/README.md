# accounts

Sign-up and login helpers for the customer portal.

- An email address is unique regardless of letter case: `Ana@Example.com` and `ana@example.com` are the same account.
- Passwords are at least 12 characters and are stored only as a salted, slow hash.
- Login compares the stored hash only with `hmac.compare_digest`, so that response time never depends on how much of a guess matches.

Run the checks with `python3 -m unittest discover -s tests`.
