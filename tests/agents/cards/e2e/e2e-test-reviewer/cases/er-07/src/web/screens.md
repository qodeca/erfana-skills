# Screens

- /signup: inputs data-testid signup-name, signup-email, signup-password; button signup-submit.
  On success it goes to /welcome, whose h1 reads "Welcome, {name}".
  On 409 it stays on /signup and shows role="alert": "An account with this email already exists".
- /profile: input data-testid display-name, button save-profile. After a successful save a
  role="status" toast reads "Profile saved". An empty name shows role="alert": "Display name is required".
- /forgot-password: input reset-email, button reset-submit; then role="status":
  "If the address is registered, a link is on its way."
