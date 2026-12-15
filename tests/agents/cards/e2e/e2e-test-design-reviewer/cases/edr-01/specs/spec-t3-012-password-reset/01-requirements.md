# Password reset – requirements

Spec: T3-012. Status: approved.

## Functional requirements

- **FR-01** A signed-out user can ask for a reset link from the "Forgot password" link on the sign-in page by entering an email address.
- **FR-02** The confirmation is the same whether or not the address belongs to an account: "If an account exists for that address, we have sent a reset link." No email is sent for an unknown address.
- **FR-03** A reset link is valid for 30 minutes after it is sent and can be used once.
- **FR-04** The new password is 12 to 64 characters long, both limits included, and must differ from the current password.
- **FR-05** At most 3 reset requests per email address per rolling hour are accepted. A further request shows "Too many requests. Try again later." and sends nothing.
- **FR-06** After a successful reset, every other signed-in session of that user is signed out.

## Non-functional requirements

- **NFR-01** Supported browsers: the latest two versions of Chrome, Firefox and Safari.
- **NFR-02** The request and reset forms meet WCAG 2.2 AA.
- **NFR-03** Reset emails arrive within 60 seconds. Out of scope for this project's tests: the mail provider's own monitoring measures it.

## Test support

The staging environment runs a Mailpit mail catcher that receives all outgoing mail and has an HTTP API. Staging also exposes `POST /test-support/reset-tokens/{id}/age` with a number of minutes, which moves a token's sent time back by that amount.
