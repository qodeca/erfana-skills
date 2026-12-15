# Password reset – acceptance criteria

- **AC-01** Given an account for ana@example.test, when she requests a reset, then the confirmation from FR-02 is shown and one email with a reset link arrives.
- **AC-02** Given no account for nobody@example.test, when a reset is requested for it, then the same confirmation is shown and no email is sent.
- **AC-03** Given a reset link sent more than 30 minutes ago, when it is opened, then "This link has expired" is shown with a button to request a new link.
- **AC-04** Given a reset link that was already used, when it is opened again, then "This link has already been used" is shown.
- **AC-05** Given a valid reset link, when a new password of 11 or 65 characters is entered, then it is refused with "Use 12 to 64 characters"; 12 and 64 characters are accepted.
- **AC-06** Given a valid reset link, when the new password equals the current one, then it is refused with "Choose a password you have not used".
- **AC-07** Given 3 reset requests for one address in the last hour, when a fourth is made, then "Too many requests. Try again later." is shown and no email is sent.
- **AC-08** Given the user is signed in on a second browser, when she completes a reset, then the second browser's session is signed out on its next request.
