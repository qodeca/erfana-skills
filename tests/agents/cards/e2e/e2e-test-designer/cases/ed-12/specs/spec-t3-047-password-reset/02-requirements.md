# Requirements

## Functional requirements

- **FR-01** The sign-in page has a "Forgot password?" link. The user enters an email address and selects "Send link". The page always shows "If an account exists for this email, we sent a reset link", whether or not an account exists.
- **FR-02** A reset link is valid for 30 minutes and can be used once.
- **FR-03** The new password is at least 10 characters long, contains at least one digit, and differs from the current password.
- **FR-04** After a successful reset, every other session of the account is signed out. The user is signed in on this device and sees the dashboard with the message "Your password has been changed".
- **FR-05** At most 3 reset emails are sent per account per hour. Further requests in that hour show the same message as FR-01 but send no email.
- **FR-06** If the account is locked after too many failed sign-ins, a successful reset unlocks it.

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. Error messages are announced to screen readers.
- **NFR-03** Reset emails are limited to 3 per account per hour (see FR-05).
