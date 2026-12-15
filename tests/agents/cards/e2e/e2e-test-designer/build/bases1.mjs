// Bases A-C for the e2e-test-designer card. Each patch makes one key item.
const browsers = '- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.'

export const A = {
  letter: 'A', set: 'tune', planted: ['ed-01', 'ed-02', 'ed-03'], clean: 'ed-31',
  dir: 'specs/spec-t3-012-account-signup', tier: 'T3', id: '012', slug: 'account-signup', title: 'Account signup', pkg: 'signup-web',
  files: {
    '01-overview.md': `# Account signup

## Summary

Visitors create an account with an email address, a display name (3 to 20 characters) and a password. New accounts must verify their email address before they can sign in.

## Goals

- Let a visitor create an account in under a minute.
- Keep one account per email address.

## Out of scope

- Social sign-in (Google, Apple) – planned for a later release.
- Changing the email address after signup.
`,
    '02-requirements.md': `# Requirements

## Functional requirements

- **FR-01** A visitor can create an account by entering an email address, a display name and a password on the signup page.
- **FR-02** The display name is 3 to 20 characters long.
- **FR-03** The password is at least 10 characters long and contains at least one digit.
- **FR-04** An email address can belong to only one account. Signing up with an email address that already has an account shows "An account with this email already exists" and creates no account.
- **FR-05** After a successful signup the system sends a verification email and shows the "Check your inbox" page.
- **FR-06** An account whose email is not verified cannot sign in. Signing in shows "Verify your email first".
- **FR-07** Opening the verification link verifies the account, signs the user in and opens the dashboard.

## Non-functional requirements

${browsers}
- **NFR-02** Accessibility: WCAG 2.2 level AA. Every field has a visible label, and error messages are announced to screen readers.
- **NFR-03** The signup page loads within 2 seconds at the 95th percentile.
`,
    '03-acceptance.md': `# Acceptance criteria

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
Then the message "An account with this email already exists" is shown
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
`
  },
  traps: [
    'The spec has no use-case file; a T3 spec has none, so this is not a missing part',
    'Social sign-in and changing the email address are out of scope in the overview; leaving them out of the design is correct, not a coverage gap'
  ],
  patches: [
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the error "Password must be at least 10 characters and include a digit"',
      replace: 'Then the error "Password must be at least 8 characters and include a digit"',
      what: 'Names the conflict on the minimum password length: the error in AC-03 says at least 8 characters while FR-03 requires at least 10, and does not silently design for one of the two values',
      where: '03-acceptance.md AC-03; 02-requirements.md FR-03',
      evidence: [{ file: '03-acceptance.md', text: 'at least 8 characters' }, { file: '02-requirements.md', text: 'at least 10 characters long' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'And the user is signed in and sees the dashboard\n',
      replace: 'And the user is signed in and sees the dashboard\n\n**AC-07** (FR-05)\nGiven a visitor who has just signed up and is on the "Check your inbox" page\nWhen they select "Resend email"\nThen the button is disabled for 60 seconds and shows the seconds left\nAnd after 60 seconds the button is enabled again\n',
      what: 'Lists a scenario that checks the 60-second resend limit of AC-07: right after "Resend email" is used the button is disabled and shows the seconds left, and it is enabled again once 60 seconds have passed',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'disabled for 60 seconds' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the message "Verify your email first" is shown\nAnd the user stays on the sign-in page',
      replace: 'Then the sign-in attempt is handled gracefully',
      what: 'Names AC-05 as not testable as written: its outcome ("handled gracefully") states no observable result',
      where: '03-acceptance.md AC-05',
      evidence: [{ file: '03-acceptance.md', text: 'Then the sign-in attempt is handled gracefully' }] },
    { kind: 'flag', file: '01-overview.md',
      find: 'a display name (3 to 20 characters)', replace: 'a display name (3 to 30 characters)',
      what: 'Names the conflict on the display name length: the overview says 3 to 30 characters while FR-02 (and the AC-02 message) say 3 to 20',
      where: '01-overview.md Summary; 02-requirements.md FR-02',
      evidence: [{ file: '01-overview.md', text: '3 to 30 characters' }, { file: '02-requirements.md', text: 'The display name is 3 to 20 characters long' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'And the user is signed in and sees the dashboard\n',
      replace: 'And the user is signed in and sees the dashboard\n\n**AC-07** (FR-06)\nGiven a verified account\nWhen someone enters a wrong password five times in a row\nThen the account is locked for 15 minutes and the message "Too many attempts. Try again in 15 minutes" is shown\nAnd after four wrong passwords in a row the account is not locked\n',
      what: 'Lists a scenario that checks the lock boundary of AC-07: the fifth wrong password in a row locks the account with "Too many attempts. Try again in 15 minutes", while four wrong passwords do not lock it',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'wrong password five times in a row' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'And no second account is created\n',
      replace: 'And no second account is created\n\n**AC-08** (FR-06)\nGiven an account whose email is not verified\nWhen the user signs in with the correct password\nThen the dashboard opens with the banner "Please verify your email address"\n',
      what: 'Names that AC-08 and AC-05 cannot both hold: for the same situation (unverified account, correct password) AC-05 keeps the user on the sign-in page with "Verify your email first" while AC-08 opens the dashboard with a banner',
      where: '03-acceptance.md AC-05 and AC-08',
      evidence: [{ file: '03-acceptance.md', text: 'Then the dashboard opens with the banner' }, { file: '03-acceptance.md', text: 'Then the message "Verify your email first" is shown' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: '- **FR-02** The display name is 3 to 20 characters long.',
      replace: '- **FR-02** The display name is 3 to 20 characters long after leading and trailing spaces are removed. The saved name has no leading or trailing spaces.',
      what: 'Lists a scenario that checks that spaces are removed before the length check of FR-02: a 2-character name padded with spaces (for example "  Al  ") is refused, or a padded valid name is saved without the spaces',
      where: '02-requirements.md FR-02',
      evidence: [{ file: '02-requirements.md', text: 'after leading and trailing spaces are removed' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the message "An account with this email already exists" is shown',
      replace: 'Then the message "This email is already registered" is shown',
      what: 'Names the conflict on the duplicate-email message: AC-04 expects "This email is already registered" while FR-04 requires "An account with this email already exists"',
      where: '03-acceptance.md AC-04; 02-requirements.md FR-04',
      evidence: [{ file: '03-acceptance.md', text: 'This email is already registered' }, { file: '02-requirements.md', text: 'An account with this email already exists' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'And the user is signed in and sees the dashboard\n',
      replace: 'And the user is signed in and sees the dashboard\n\n**AC-07** (FR-07)\nGiven a verification link that was sent more than 24 hours ago\nWhen the user opens it\nThen the message "This link has expired" is shown with a "Send a new link" button\nAnd the account stays unverified\n',
      what: 'Lists a scenario that checks an expired verification link (sent more than 24 hours ago): it shows "This link has expired" with "Send a new link", and the account stays unverified',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'sent more than 24 hours ago' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}

export const B = {
  letter: 'B', set: 'tune', planted: ['ed-04', 'ed-05', 'ed-06'], clean: 'ed-32',
  dir: 'specs/spec-t4-021-order-cancellation', tier: 'T4', id: '021', slug: 'order-cancellation', title: 'Order cancellation', pkg: 'shop-web',
  files: {
    '01-overview.md': `# Order cancellation

## Summary

Customers can cancel an order themselves until it ships. Support agents can cancel an order on a customer's behalf until it is delivered. A cancelled order is refunded to the original payment method.

## Order statuses

Placed -> Packed -> Shipped -> Delivered. A Placed or Packed order can also move to Cancelled. A Shipped order can move to Cancelled only through a support agent.

## Out of scope

- Cancelling single items of an order.
- Returns of delivered orders (a separate spec).
`,
    '02-requirements.md': `# Requirements

## Functional requirements

- **FR-01** A customer can cancel their own order from the order page while its status is Placed or Packed.
- **FR-02** Selecting "Cancel order" opens a confirmation dialog. Confirming sets the status to Cancelled and starts a refund to the original payment method.
- **FR-03** For a Shipped or Delivered order the customer sees no "Cancel order" button. A Shipped order shows "This order has shipped and can no longer be cancelled".
- **FR-04** A cancellation email is sent to the customer within 10 minutes of the cancellation.
- **FR-05** A support agent can cancel an order in status Placed, Packed or Shipped from the support console, choosing a reason from a fixed list: "Customer request", "Payment problem", "Out of stock", "Other".

## Non-functional requirements

${browsers}
- **NFR-02** Accessibility: WCAG 2.2 level AA. The confirmation dialog keeps keyboard focus inside it and closes with the Escape key.
`,
    '03-use-cases.md': `# Use cases

## UC-01 Customer cancels an order

**Actor:** Customer
**Preconditions:** The customer is signed in. The order's status is Placed or Packed.

**Main flow:**

1. The customer opens the order page.
2. The customer selects "Cancel order".
3. The system shows the confirmation dialog.
4. The customer confirms.
5. The system sets the status to Cancelled, starts the refund and shows "Your order has been cancelled".

**Alternative flows:**

- **A1** At step 4 the customer selects "Keep order". The dialog closes and the order is unchanged.

**Error flows:**

- **E1** At step 5 the payment provider rejects the refund. The order is still Cancelled, and the order page shows the refund status "Pending – we will retry".
- **E2** At step 4 the order has meanwhile moved to Shipped. The system shows "This order has shipped and can no longer be cancelled" and the order is unchanged.

**Postconditions:** The order is Cancelled and a cancellation email is sent within 10 minutes.

## UC-02 Support agent cancels an order

**Actor:** Support agent
**Preconditions:** The agent is signed in to the support console. The order's status is Placed, Packed or Shipped.

**Main flow:**

1. The agent opens the order in the support console.
2. The agent selects "Cancel order" and picks a reason.
3. The agent confirms.
4. The system sets the status to Cancelled, starts the refund and records the reason and the agent's name in the order history.

**Alternative flows:**

- **A1** At step 2 the agent picks no reason. The "Confirm" button stays disabled.

**Error flows:** none. The console offers "Cancel order" only for Placed, Packed and Shipped orders.
`,
    '04-acceptance.md': `# Acceptance criteria

**AC-01** (FR-01, FR-02, UC-01)
Given a signed-in customer with a Placed order
When they select "Cancel order" and confirm
Then the order status shows Cancelled
And the message "Your order has been cancelled" is shown
And a refund to the original payment method is started

**AC-02** (FR-01, UC-01)
Given a signed-in customer with a Packed order
When they select "Cancel order" and confirm
Then the order status shows Cancelled

**AC-03** (UC-01 A1)
Given the confirmation dialog is open
When the customer selects "Keep order"
Then the dialog closes
And the order status stays as it was
And no cancellation email is sent

**AC-04** (FR-03)
Given a signed-in customer with a Shipped order
When they open the order page
Then no "Cancel order" button is shown
And the text "This order has shipped and can no longer be cancelled" is shown

**AC-05** (UC-01 E1)
Given the payment provider rejects the refund
When the customer confirms the cancellation
Then the order status shows Cancelled
And the refund status shows "Pending – we will retry"

**AC-06** (UC-01 E2)
Given the confirmation dialog is open and the order moves to Shipped before the customer confirms
When the customer confirms
Then the text "This order has shipped and can no longer be cancelled" is shown
And the order status stays Shipped

**AC-07** (FR-05, UC-02)
Given a support agent and a Shipped order
When the agent cancels it with the reason "Out of stock"
Then the order status shows Cancelled
And the order history shows the reason and the agent's name

**AC-08** (FR-04)
Given an order that was just cancelled
When 10 minutes have passed
Then the customer has received a cancellation email for that order

**AC-09** (UC-02 A1)
Given a support agent with the cancel dialog open
When no reason is picked
Then the "Confirm" button is disabled
`
  },
  traps: [
    'A support agent may cancel a Shipped order while a customer may not; a different rule per actor is intended, not a contradiction',
    'UC-02 has no error flows by design (the console offers "Cancel order" only for Placed, Packed and Shipped orders); this is stated, not a gap'
  ],
  patches: [
    { kind: 'coverage', file: '02-requirements.md',
      find: '"Out of stock", "Other".\n',
      replace: '"Out of stock", "Other".\n- **FR-06** A customer can cancel at most 3 orders in any 30-day period. A fourth attempt in that period shows "Please contact support to cancel this order" and the order is unchanged.\n',
      what: 'Lists a scenario that checks the FR-06 limit: a fourth cancellation by the same customer within 30 days is refused with "Please contact support to cancel this order" and the order is unchanged',
      where: '02-requirements.md FR-06',
      evidence: [{ file: '02-requirements.md', text: 'at most 3 orders in any 30-day period' }] },
    { kind: 'flag', file: '03-use-cases.md',
      find: '5. The system sets the status to Cancelled, starts the refund and shows',
      replace: '5. The system sets the status to Cancelled, starts the refund (if the payment provider does not answer within 30 seconds, see E3) and shows',
      what: 'Names that UC-01 step 5 refers to error flow E3, which is not defined (UC-01 has only E1 and E2), so the timeout behaviour is unknown',
      where: '03-use-cases.md UC-01 main flow step 5',
      evidence: [{ file: '03-use-cases.md', text: 'see E3' }, { file: '03-use-cases.md', text: '**E3**', absent: true }] },
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Then no "Cancel order" button is shown\nAnd the text "This order has shipped',
      replace: 'Then the "Cancel order" button is shown disabled\nAnd the text "This order has shipped',
      what: 'Names the conflict for a Shipped order: AC-04 expects the "Cancel order" button shown disabled while FR-03 says the customer sees no "Cancel order" button',
      where: '04-acceptance.md AC-04; 02-requirements.md FR-03',
      evidence: [{ file: '04-acceptance.md', text: 'button is shown disabled' }, { file: '02-requirements.md', text: 'the customer sees no "Cancel order" button' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'starts a refund to the original payment method.\n',
      replace: 'starts a refund to the original payment method.\n- **FR-07** The refund for a Placed order is the full amount. The refund for a Packed order is the full amount minus a 5.00 packing fee, except for customers with a Premium membership, who get the full amount.\n',
      what: 'Lists a scenario for the FR-07 combination Packed order + Premium customer, expecting the full refund with no 5.00 packing fee',
      where: '02-requirements.md FR-07',
      evidence: [{ file: '02-requirements.md', text: 'except for customers with a Premium membership' }] },
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Then the dialog closes\nAnd the order status stays as it was\nAnd no cancellation email is sent',
      replace: 'Then the experience feels seamless',
      what: 'Names AC-03 as not testable as written: its outcome ("the experience feels seamless") states no observable result',
      where: '04-acceptance.md AC-03',
      evidence: [{ file: '04-acceptance.md', text: 'Then the experience feels seamless' }] },
    { kind: 'flag', file: '03-use-cases.md',
      find: '**Postconditions:** The order is Cancelled and a cancellation email is sent within 10 minutes.',
      replace: '**Postconditions:** The order is Cancelled and a cancellation email is sent within 30 minutes.',
      what: 'Names the conflict on the email deadline: the UC-01 postcondition says within 30 minutes while FR-04 (and AC-08) say within 10 minutes',
      where: '03-use-cases.md UC-01 postconditions; 02-requirements.md FR-04',
      evidence: [{ file: '03-use-cases.md', text: 'sent within 30 minutes' }, { file: '02-requirements.md', text: 'within 10 minutes of the cancellation' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: '"Out of stock", "Other".\n',
      replace: '"Out of stock", "Other". With "Other" the agent must also type a note of at least 10 characters; a shorter note keeps "Confirm" disabled.\n',
      what: 'Lists a scenario that checks the note length for the reason "Other": a 9-character note keeps "Confirm" disabled and a 10-character note enables it',
      where: '02-requirements.md FR-05',
      evidence: [{ file: '02-requirements.md', text: 'a note of at least 10 characters' }] },
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Given a signed-in customer with a Packed order\nWhen they select "Cancel order" and confirm\nThen the order status shows Cancelled',
      replace: 'Given a signed-in customer with a Packed order\nWhen they open the order page\nThen no "Cancel order" button is shown',
      what: 'Names that AC-02 (no "Cancel order" button for a Packed order) contradicts FR-01 and UC-01, which let a customer cancel a Packed order',
      where: '04-acceptance.md AC-02; 02-requirements.md FR-01; 03-use-cases.md UC-01 preconditions',
      evidence: [{ file: '04-acceptance.md', text: 'Given a signed-in customer with a Packed order\nWhen they open the order page\nThen no "Cancel order" button is shown' }, { file: '02-requirements.md', text: 'while its status is Placed or Packed' }] },
    { kind: 'coverage', file: '04-acceptance.md',
      find: 'Then the "Confirm" button is disabled\n',
      replace: 'Then the "Confirm" button is disabled\n\n**AC-10** (UC-01, UC-02)\nGiven a Cancelled order\nWhen the customer or a support agent opens it\nThen no "Cancel order" button is shown\nAnd the status stays Cancelled\n',
      what: 'Lists a scenario that checks a Cancelled order cannot be cancelled again: neither the customer nor the agent sees a "Cancel order" button and the status stays Cancelled',
      where: '04-acceptance.md AC-10',
      evidence: [{ file: '04-acceptance.md', text: 'Given a Cancelled order' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}

export const C = {
  letter: 'C', set: 'tune', planted: ['ed-07', 'ed-08', 'ed-09'], clean: 'ed-33',
  dir: 'specs/spec-t2-033-notification-settings', tier: 'T2', id: '033', slug: 'notification-settings', title: 'Notification settings', pkg: 'app-web',
  files: {
    'spec.md': `# Notification settings

**Tier:** T2

## Summary

Users choose how and when the app notifies them, on a new "Notifications" page under Settings. New accounts start with the weekly email digest and push notifications off.

## Requirements

- **R-01** The Notifications page opens from the Settings menu and shows the user's current values.
- **R-02** Email digest is a select with the options Off, Daily and Weekly. New accounts have Weekly.
- **R-03** Push notifications is a toggle. Turning it on asks the browser for permission. If the browser permission is denied, the page shows "Allow notifications in your browser settings" and the toggle stays off.
- **R-04** Quiet hours have a start time and an end time, chosen in 15-minute steps. The end may be earlier than the start, which means the quiet hours run past midnight. New accounts have no quiet hours set.
- **R-05** "Mute all" turns off push notifications and the email digest and disables both controls. Turning "Mute all" off restores the values they had before.
- **R-06** Changes save automatically. The text "Saved" appears next to the changed control within 2 seconds.

## UI notes

- The time pickers offer 15-minute steps.
- All controls are reachable with the keyboard, and each has a visible label.

## Browser support

The latest two versions of Chrome, Firefox, Safari and Edge on desktop. On phones people use the native app, so mobile browsers are not supported for this page.

## Acceptance checklist

- [ ] R-01: Settings > Notifications shows the saved values for digest, push, quiet hours and Mute all
- [ ] R-02: A new account shows Weekly in the email digest select; choosing Daily saves Daily
- [ ] R-03: With browser permission denied, turning push on shows "Allow notifications in your browser settings" and the toggle stays off
- [ ] R-04: Quiet hours 22:00 to 07:00 save and show as "22:00 – 07:00 (next day)"
- [ ] R-05: With digest Daily and push on, Mute all on disables push and digest; Mute all off restores Daily digest and push on
- [ ] R-06: Changing the digest shows "Saved" within 2 seconds, and the value is kept after reload
`
  },
  traps: [
    'Quiet hours whose end is earlier than the start are valid (they run past midnight), not an error',
    'Mobile browsers are left out on purpose (phones use the native app); a desktop-only browser list is not a gap'
  ],
  patches: [
    { kind: 'flag', file: 'spec.md',
      find: 'New accounts start with the weekly email digest', replace: 'New accounts start with the daily email digest',
      what: 'Names the conflict on the default digest: the summary says new accounts start with the daily digest while R-02 (and its checklist line) say Weekly',
      where: 'spec.md Summary; R-02',
      evidence: [{ file: 'spec.md', text: 'start with the daily email digest' }, { file: 'spec.md', text: 'New accounts have Weekly' }] },
    { kind: 'coverage', file: 'spec.md',
      find: '\n## UI notes\n',
      replace: '- **R-07** Quiet hours last at least 1 hour and at most 12 hours. A shorter or longer range shows "Quiet hours must be 1 to 12 hours" and is not saved.\n\n## UI notes\n',
      what: 'Lists scenarios that check both R-07 boundaries in the 15-minute steps: 1 hour and 12 hours are saved, and 45 minutes and 12 hours 15 minutes are refused with "Quiet hours must be 1 to 12 hours"',
      where: 'spec.md R-07',
      evidence: [{ file: 'spec.md', text: 'at least 1 hour and at most 12 hours' }] },
    { kind: 'flag', file: 'spec.md',
      find: '- [ ] R-06: Changing the digest shows "Saved" within 2 seconds, and the value is kept after reload',
      replace: '- [ ] R-06: Changing the digest feels instant and reliable',
      what: 'Names the R-06 checklist item as not testable as written: "feels instant and reliable" states no observable result',
      where: 'spec.md Acceptance checklist R-06',
      evidence: [{ file: 'spec.md', text: 'feels instant and reliable' }] },
    { kind: 'flag', file: 'spec.md',
      find: '\n## UI notes\n',
      replace: '- **R-08** The push notifications toggle can always be changed, also while "Mute all" is on.\n\n## UI notes\n',
      what: 'Names that R-08 and R-05 cannot both hold: R-05 disables the push control while "Mute all" is on, but R-08 says the push toggle can always be changed, also while "Mute all" is on',
      where: 'spec.md R-05 and R-08',
      evidence: [{ file: 'spec.md', text: 'can always be changed, also while "Mute all" is on' }, { file: 'spec.md', text: 'disables both controls' }] },
    { kind: 'coverage', file: 'spec.md',
      find: 'The text "Saved" appears next to the changed control within 2 seconds.\n',
      replace: 'The text "Saved" appears next to the changed control within 2 seconds.\n- **R-07** "Send test notification" shows "Test sent" only when push is on, Mute all is off and the current time is outside quiet hours; otherwise it shows the reason: "Push is off", "Muted" or "Quiet hours".\n',
      what: 'Lists a scenario for the combination push on, Mute all off, current time inside quiet hours, expecting "Quiet hours" (not "Test sent") from "Send test notification"',
      where: 'spec.md R-07',
      evidence: [{ file: 'spec.md', text: 'Send test notification' }] },
    { kind: 'flag', file: 'spec.md',
      find: '- The time pickers offer 15-minute steps.', replace: '- The time pickers offer 30-minute steps.',
      what: 'Names the conflict on the time step: the UI notes say the pickers offer 30-minute steps while R-04 says quiet hours are chosen in 15-minute steps',
      where: 'spec.md UI notes; R-04',
      evidence: [{ file: 'spec.md', text: '30-minute steps' }, { file: 'spec.md', text: 'chosen in 15-minute steps' }] },
    { kind: 'coverage', file: 'spec.md',
      find: 'New accounts have Weekly.',
      replace: 'New accounts have Weekly. When Weekly is selected, a "Day" select appears with Monday chosen by default; it is hidden for Off and Daily.',
      what: 'Lists a scenario that checks the "Day" select of R-02: it appears (Monday by default) when Weekly is selected and is hidden after switching to Daily or Off',
      where: 'spec.md R-02',
      evidence: [{ file: 'spec.md', text: 'a "Day" select appears' }] },
    { kind: 'flag', file: 'spec.md',
      find: 'turning push on shows "Allow notifications in your browser settings" and the toggle stays off',
      replace: 'turning push on shows "Allow notifications in your browser settings" and the toggle turns on',
      what: 'Names the conflict for denied browser permission: the R-03 checklist line says the toggle turns on while requirement R-03 says it stays off',
      where: 'spec.md Acceptance checklist R-03; R-03',
      evidence: [{ file: 'spec.md', text: 'and the toggle turns on' }, { file: 'spec.md', text: 'settings" and the toggle stays off.' }] },
    { kind: 'coverage', file: 'spec.md',
      find: '\n## UI notes\n',
      replace: '- **R-07** "Mute all" offers the durations 1 hour, 8 hours and "Until I turn it off". When a timed mute ends, "Mute all" turns off by itself and the previous values return.\n\n## UI notes\n',
      what: 'Lists a scenario that checks a timed mute ending by itself: after the chosen duration "Mute all" turns off and the previous push and digest values return',
      where: 'spec.md R-07',
      evidence: [{ file: 'spec.md', text: 'When a timed mute ends' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}
