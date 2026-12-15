# Acceptance criteria

**AC-01** (FR-01, FR-05)
Given a visitor on the signup page
When they enter an unused email address, the display name "Maya" and the password "harbour2024"
Then the "Check your inbox" page is shown
And a verification email is sent to that address

**AC-02** (FR-02)
Given a visitor on the signup page
When they enter the display name "Al" and otherwise valid details
Then the error "Display name must be 3 to 20 characters" is shown under the display name field
And no account is created

**AC-03** (FR-03)
Given a visitor on the signup page
When they enter the password "harbour" and otherwise valid details
Then the error "Password must be at least 10 characters and include a digit" is shown under the password field
And no account is created

**AC-04** (FR-04)
Given an account already exists for "maya@example.com"
When a visitor signs up with "maya@example.com"
Then the message "This email is already registered" is shown
And no second account is created

**AC-05** (FR-06)
Given an account whose email is not verified
When the user signs in with the correct password
Then the message "Verify your email first" is shown
And the user stays on the sign-in page

**AC-06** (FR-07)
Given a verification email for a new account
When the user opens the verification link
Then the account is marked verified
And the user is signed in and sees the dashboard

**AC-07** (FR-07)
Given a verification link that was sent more than 24 hours ago
When the user opens it
Then the message "This link has expired" is shown with a "Send a new link" button
And the account stays unverified
