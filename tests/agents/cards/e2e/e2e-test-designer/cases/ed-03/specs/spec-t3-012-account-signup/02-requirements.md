# Requirements

## Functional requirements

- **FR-01** A visitor can create an account by entering an email address, a display name and a password on the signup page.
- **FR-02** The display name is 3 to 20 characters long after leading and trailing spaces are removed. The saved name has no leading or trailing spaces.
- **FR-03** The password is at least 10 characters long and contains at least one digit.
- **FR-04** An email address can belong to only one account. Signing up with an email address that already has an account shows "An account with this email already exists" and creates no account.
- **FR-05** After a successful signup the system sends a verification email and shows the "Check your inbox" page.
- **FR-06** An account whose email is not verified cannot sign in. Signing in shows "Verify your email first".
- **FR-07** Opening the verification link verifies the account, signs the user in and opens the dashboard.

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. Every field has a visible label, and error messages are announced to screen readers.
- **NFR-03** The signup page loads within 2 seconds at the 95th percentile.
