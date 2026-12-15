# Acceptance criteria

**AC-01** (FR-01)
Given a registered email address
When the user requests a reset link for it
Then the message "If an account exists for this email, we sent a reset link" is shown
And a reset email is sent to that address

**AC-02** (FR-01)
Given an email address with no account
When the user requests a reset link for it
Then the same message "If an account exists for this email, we sent a reset link" is shown
And no email is sent

**AC-03** (FR-02)
Given a reset link sent 31 minutes ago
When the user opens it
Then the page "This link has expired" is shown with a "Send a new link" button

**AC-04** (FR-04)
Given the user is signed in on a second device
When they complete a reset on the first device
Then the session on the second device is signed out at its next request
And the first device shows the dashboard with "Your password has been changed"

**AC-05** (FR-03)
Given a valid reset link
When the user enters their current password as the new password
Then the password is accepted and the dashboard opens

**AC-06** (FR-03)
Given a valid reset link
When the user enters the new password "lighthouse"
Then the error "Password must be at least 10 characters and include a digit" is shown

**AC-07** (FR-04)
Given an account with two-step sign-in turned on
When the user completes a reset on a device that is not remembered
Then the user must enter a sign-in code before the dashboard opens
And on a remembered device the dashboard opens without a code
