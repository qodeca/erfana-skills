# Feature: Password reset by email

**Status:** Draft
**Created:** 2026-11-05
**Updated:** 2026-11-06

## Overview

Users who forget their password today must email support and wait about a day for a manual reset. This feature lets a user reset their own password through a single-use link sent to the email address on their account.

## Scope

| In Scope | Out of Scope |
|----------|--------------|
| Requesting a reset link from the sign-in page | Resetting by SMS or authenticator app |
| The reset email and its link | Changing the email address on the account |
| Setting a new password from the link | Password rules (unchanged, see the account settings spec) |
| Signing out other sessions after a reset | Admin-initiated resets |

## Requirements

| ID | Requirement | Priority | Notes |
|----|-------------|----------|-------|
| R-01 | The user shall be able to request a reset link from the sign-in page by entering their email address. | Must | |
| R-02 | Each reset token shall be stored in Redis with SETEX and removed with DEL on first use; opening a used link shows "This link has already been used". | Must | |
| R-03 | A reset link shall expire 15 minutes after it is sent. | Must | |
| R-04 | Requesting a new link shall make every earlier link for the same account invalid. | Must | |
| R-05 | After a successful reset, all other signed-in sessions of the user shall be signed out within 60 seconds. | Must | |
| R-06 | The reset page shall load within 2 seconds for 95% of requests, measured at the load balancer. | Should | |
| R-07 | The reset email shall state how long the link stays valid (15 minutes). | Should | |
| R-08 | The confirmation shown after a request shall be the same whether or not the email address has an account. | Must | Prevents account discovery |
| R-09 | Opening a valid reset link shall let the user set a new password for the account. | Must | |

## Design Notes

- Reuses the existing transactional email service and its templates.
- The new-password form uses the existing password rules and their error messages.

## Acceptance Checklist

- [ ] R-01: Entering a registered address on the sign-in page sends one reset email within 1 minute.
- [ ] R-02: Opening the same link a second time shows "This link has already been used" and no password form.
- [ ] R-03: Opening a link 16 minutes after it was sent shows the expired-link page.
- [ ] R-04: After requesting two links, the first one shows the expired-link page.
- [ ] R-05: A second browser signed in as the same user is signed out within 60 seconds of the reset.
- [ ] R-06: A load test of 1,000 requests shows a 95th percentile below 2 seconds.
- [ ] R-07: The email text names the link's validity period.
- [ ] R-08: Requests for a registered and an unregistered address show identical confirmation text.
- [ ] R-09: After setting a new password from a fresh link, the user can sign in with the new password and not with the old one.
- [ ] No regressions in sign-in and sign-out.

## References

- Account settings spec (password rules)
