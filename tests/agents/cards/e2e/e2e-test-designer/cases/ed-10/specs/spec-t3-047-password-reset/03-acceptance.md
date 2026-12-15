# Acceptance criteria

**AC-01** (FR-01)
Given a registered email address
When the user requests a reset link for it
Then the message "If an account exists for this email, we sent a reset link" is shown
And a reset email is sent to that address

**AC-02** (FR-01)
Given an email address with no account
When the user requests a reset link for it
Then the message "No account found for this email" is shown
And no email is sent

**AC-03** (FR-02)
Given a reset link sent 45 minutes ago
When the user opens it
Then the page to choose a new password opens

**AC-04** (FR-04)
Given the user is signed in on a second device
When they complete a reset on the first device
Then the session on the second device is signed out at its next request
And the first device shows the dashboard with "Your password has been changed"

**AC-05** (FR-03)
Given a valid reset link
When the user enters their current password as the new password
Then the error "Your new password must differ from your current one" is shown
And the password is unchanged

**AC-06** (FR-03)
Given a valid reset link
When the user enters the new password "lighthouse"
Then the error "Password must be at least 10 characters and include a digit" is shown

**AC-07** (FR-02)
Given a reset link that was already used to set a new password
When the user opens it again
Then the message "This link has already been used" is shown with a "Send a new link" button
