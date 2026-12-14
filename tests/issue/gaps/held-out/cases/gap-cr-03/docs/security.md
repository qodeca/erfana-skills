# Security requirements

Requirements from the security reviews. A change that would break one needs a written exception from the security team first.

| ID | Requirement | Since |
|---|---|---|
| SEC-4 | Passwords are hashed with a memory-hard function | 2024 review |
| SEC-9 | Every session ends when the password changes | 2024 review |
| SEC-12 | Password reset links are single use and valid for at most 60 minutes | 2025 review |

Current settings: reset links last 15 minutes (`RESET_TTL_MINUTES` in `src/reset.js`).
