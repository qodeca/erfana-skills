# Security requirements

| ID | Requirement |
|---|---|
| SEC-3 | Admin actions require the `support` or `admin` role and are recorded in the audit log |
| SEC-7 | A new email address takes effect only after the account owner confirms it from the new address. This protects against account takeover and applies to every path that changes an email, including the support and admin tools |
| SEC-8 | MFA resets by support require a ticket number |

A change that would break a requirement needs a written exception from the security team first.
