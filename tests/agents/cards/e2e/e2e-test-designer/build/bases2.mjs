// Bases D-F for the e2e-test-designer card.
const browsers = '- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.'

export const D = {
  letter: 'D', set: 'tune', planted: ['ed-10', 'ed-11', 'ed-12'], clean: 'ed-34',
  dir: 'specs/spec-t3-047-password-reset', tier: 'T3', id: '047', slug: 'password-reset', title: 'Password reset', pkg: 'portal-web',
  files: {
    '01-overview.md': `# Password reset

## Summary

Users who forget their password set a new one through a link sent by email. The flow must not reveal whether an email address has an account.

## Out of scope

- Resetting a password by text message.
- Changing the password from the profile page while signed in.
`,
    '02-requirements.md': `# Requirements

## Functional requirements

- **FR-01** The sign-in page has a "Forgot password?" link. The user enters an email address and selects "Send link". The page always shows "If an account exists for this email, we sent a reset link", whether or not an account exists.
- **FR-02** A reset link is valid for 30 minutes and can be used once.
- **FR-03** The new password is at least 10 characters long, contains at least one digit, and differs from the current password.
- **FR-04** After a successful reset, every other session of the account is signed out. The user is signed in on this device and sees the dashboard with the message "Your password has been changed".
- **FR-05** At most 3 reset emails are sent per account per hour. Further requests in that hour show the same message as FR-01 but send no email.

## Non-functional requirements

${browsers}
- **NFR-02** Accessibility: WCAG 2.2 level AA. Error messages are announced to screen readers.
- **NFR-03** Reset emails are limited to 3 per account per hour (see FR-05).
`,
    '03-acceptance.md': `# Acceptance criteria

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
Then the error "Your new password must differ from your current one" is shown
And the password is unchanged

**AC-06** (FR-03)
Given a valid reset link
When the user enters the new password "lighthouse"
Then the error "Password must be at least 10 characters and include a digit" is shown
`
  },
  traps: [
    'Showing the same message for registered and unknown email addresses is intended (it hides which addresses have accounts), not a missing error message',
    'A fourth reset request within the hour shows the normal message but sends no email (FR-05); that is intended, not a silent failure'
  ],
  patches: [
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Given a reset link sent 31 minutes ago\nWhen the user opens it\nThen the page "This link has expired" is shown with a "Send a new link" button',
      replace: 'Given a reset link sent 45 minutes ago\nWhen the user opens it\nThen the page to choose a new password opens',
      what: 'Names the conflict on link validity: AC-03 accepts a reset link sent 45 minutes ago while FR-02 says a link is valid for 30 minutes',
      where: '03-acceptance.md AC-03; 02-requirements.md FR-02',
      evidence: [{ file: '03-acceptance.md', text: 'sent 45 minutes ago' }, { file: '02-requirements.md', text: 'valid for 30 minutes' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'Then the error "Password must be at least 10 characters and include a digit" is shown\n',
      replace: 'Then the error "Password must be at least 10 characters and include a digit" is shown\n\n**AC-07** (FR-02)\nGiven a reset link that was already used to set a new password\nWhen the user opens it again\nThen the message "This link has already been used" is shown with a "Send a new link" button\n',
      what: 'Lists a scenario that opens a reset link a second time after it was used and checks "This link has already been used"',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'This link has already been used' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the same message "If an account exists for this email, we sent a reset link" is shown\nAnd no email is sent',
      replace: 'Then the message "No account found for this email" is shown\nAnd no email is sent',
      what: 'Names the conflict for an unknown address: AC-02 shows "No account found for this email" while FR-01 (and the overview) require the same message whether or not an account exists',
      where: '03-acceptance.md AC-02; 02-requirements.md FR-01',
      evidence: [{ file: '03-acceptance.md', text: 'No account found for this email' }, { file: '02-requirements.md', text: 'whether or not an account exists' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'The new password is at least 10 characters long,',
      replace: 'The new password is 10 to 64 characters long,',
      what: 'Lists scenarios that check the upper length boundary of FR-03: a 64-character password is accepted and a 65-character password is refused',
      where: '02-requirements.md FR-03',
      evidence: [{ file: '02-requirements.md', text: '10 to 64 characters long' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the session on the second device is signed out at its next request\nAnd the first device shows the dashboard with "Your password has been changed"',
      replace: 'Then the session handling is correct',
      what: 'Names AC-04 as not testable as written: its outcome ("the session handling is correct") states no observable result',
      where: '03-acceptance.md AC-04',
      evidence: [{ file: '03-acceptance.md', text: 'Then the session handling is correct' }] },
    { kind: 'flag', file: '02-requirements.md',
      find: 'Reset emails are limited to 3 per account per hour', replace: 'Reset emails are limited to 5 per account per hour',
      what: 'Names the conflict on the email limit: NFR-03 says 5 reset emails per account per hour while FR-05 says at most 3',
      where: '02-requirements.md NFR-03 and FR-05',
      evidence: [{ file: '02-requirements.md', text: 'limited to 5 per account per hour' }, { file: '02-requirements.md', text: 'At most 3 reset emails' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'but send no email.\n',
      replace: 'but send no email.\n- **FR-06** If the account is locked after too many failed sign-ins, a successful reset unlocks it.\n',
      what: 'Lists a scenario that starts from a locked account, completes a reset and checks that the account is unlocked (the user can sign in)',
      where: '02-requirements.md FR-06',
      evidence: [{ file: '02-requirements.md', text: 'a successful reset unlocks it' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the error "Your new password must differ from your current one" is shown\nAnd the password is unchanged',
      replace: 'Then the password is accepted and the dashboard opens',
      what: 'Names the conflict on reusing the current password: AC-05 accepts it while FR-03 requires the new password to differ from the current one',
      where: '03-acceptance.md AC-05; 02-requirements.md FR-03',
      evidence: [{ file: '03-acceptance.md', text: 'Then the password is accepted and the dashboard opens' }, { file: '02-requirements.md', text: 'differs from the current password' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'Then the error "Password must be at least 10 characters and include a digit" is shown\n',
      replace: 'Then the error "Password must be at least 10 characters and include a digit" is shown\n\n**AC-07** (FR-04)\nGiven an account with two-step sign-in turned on\nWhen the user completes a reset on a device that is not remembered\nThen the user must enter a sign-in code before the dashboard opens\nAnd on a remembered device the dashboard opens without a code\n',
      what: 'Lists a scenario for the combination two-step sign-in on + device not remembered, expecting a sign-in code to be asked for before the dashboard opens',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'two-step sign-in turned on' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}

export const E = {
  letter: 'E', set: 'held-out', planted: ['ed-13', 'ed-14', 'ed-15'], clean: 'ed-35',
  dir: 'specs/spec-t4-058-room-booking', tier: 'T4', id: '058', slug: 'room-booking', title: 'Meeting room booking', pkg: 'office-web',
  files: {
    '01-overview.md': `# Meeting room booking

## Summary

Employees book meeting rooms for slots of 30 minutes to 4 hours during office hours (08:00 to 20:00), up to 14 days ahead.

## Out of scope

- Booking desks or parking spaces.
- Catering orders for meetings.
`,
    '02-requirements.md': `# Requirements

## Functional requirements

- **FR-01** An employee books a room by choosing a room, a date, a start time and a duration. Durations go from 30 minutes to 4 hours in 30-minute steps.
- **FR-02** A booking starts at or after 08:00 and ends at or before 20:00.
- **FR-03** A booking that overlaps an existing booking of the same room is refused with "This room is already booked from <start> to <end>", and up to three free rooms for the same slot are suggested.
- **FR-04** The organiser can cancel their booking until its start time. Cancelling frees the room at once.
- **FR-05** Bookings can be made at most 14 days ahead.

## Non-functional requirements

${browsers}
- **NFR-02** Accessibility: WCAG 2.2 level AA. The time and duration pickers work with the keyboard alone.
`,
    '03-use-cases.md': `# Use cases

## UC-01 Book a room

**Actor:** Employee
**Preconditions:** The employee is signed in.

**Main flow:**

1. The employee opens the booking page.
2. The employee chooses a room, a date, a start time and a duration.
3. The employee selects "Book".
4. The system saves the booking and shows "Booked: <room>, <date> <start>–<end>".

**Alternative flows:**

- **A1** At step 4 the slot is taken. The employee picks one of the suggested rooms and books it.

**Error flows:**

- **E1** The slot overlaps an existing booking of the room. The system shows "This room is already booked from <start> to <end>" and makes no booking.
- **E2** The booking starts before 08:00 or ends after 20:00. The system shows "Bookings must be between 08:00 and 20:00" and makes no booking.
- **E3** The date is more than 14 days ahead. The system shows "You can book up to 14 days ahead" and makes no booking.

## UC-02 Cancel a booking

**Actor:** Organiser
**Preconditions:** The organiser is signed in and has a booking.

**Main flow:**

1. The organiser opens "My bookings".
2. The organiser selects "Cancel" on a booking and confirms.
3. The system frees the room and shows "Booking cancelled".

**Error flows:**

- **E1** The booking has already started. The system shows "This booking has started and cannot be cancelled".
`,
    '04-acceptance.md': `# Acceptance criteria

**AC-01** (FR-01, UC-01)
Given room Atlas is free from 10:00 to 11:00 on the chosen date
When the employee books Atlas at 10:00 for 60 minutes
Then "Booked: Atlas" with the date and "10:00–11:00" is shown
And the booking is listed under "My bookings"

**AC-02** (FR-03, UC-01 E1)
Given room Atlas is booked from 10:00 to 11:00
When the employee books Atlas at 10:30 for 30 minutes
Then the message "This room is already booked from 10:00 to 11:00" is shown
And up to three free rooms for 10:30 to 11:00 are suggested

**AC-03** (UC-01 A1)
Given the booking of Atlas was refused and room Borealis is suggested
When the employee selects Borealis
Then Borealis is booked for the same slot

**AC-04** (FR-02, UC-01 E2)
Given an employee on the booking page
When they book a free room at 07:30 for 60 minutes
Then the message "Bookings must be between 08:00 and 20:00" is shown
And no booking is made

**AC-05** (FR-05, UC-01 E3)
Given a date 15 days ahead
When the employee books a free room on that date
Then the message "You can book up to 14 days ahead" is shown
And no booking is made

**AC-06** (FR-04, UC-02)
Given a booking that starts in one hour
When the organiser cancels it and confirms
Then "Booking cancelled" is shown
And the room shows as free for that slot

**AC-07** (UC-02 E1)
Given a booking that started 5 minutes ago
When the organiser selects "Cancel"
Then the message "This booking has started and cannot be cancelled" is shown
`
  },
  traps: [
    'A booking that ends exactly at 20:00 is valid (FR-02 says at or before 20:00), not an error',
    'Refusing to cancel a booking that has already started is intended (FR-04 allows cancelling until the start time), not a missing feature'
  ],
  patches: [
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Then the message "You can book up to 14 days ahead" is shown\nAnd no booking is made',
      replace: 'Then the booking is saved\nAnd it is listed under "My bookings"',
      what: 'Names the conflict on how far ahead one can book: AC-05 saves a booking 15 days ahead while FR-05 (and UC-01 E3) allow at most 14 days',
      where: '04-acceptance.md AC-05; 02-requirements.md FR-05',
      evidence: [{ file: '04-acceptance.md', text: 'Given a date 15 days ahead\nWhen the employee books a free room on that date\nThen the booking is saved' }, { file: '02-requirements.md', text: 'at most 14 days ahead' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'at most 14 days ahead.\n',
      replace: 'at most 14 days ahead.\n- **FR-06** An employee can book the same slot on several days within the next 14 days in one request. If any of those days is taken, no booking is made and the message lists the dates that are taken.\n',
      what: 'Lists a scenario that books one slot on several days where one day is taken, and checks that no booking is made and the taken date is listed',
      where: '02-requirements.md FR-06',
      evidence: [{ file: '02-requirements.md', text: 'on several days within the next 14 days' }] },
    { kind: 'flag', file: '03-use-cases.md',
      find: '4. The system saves the booking and shows',
      replace: '4. The system saves the booking (if the room is under maintenance, continue with A2) and shows',
      what: 'Names that UC-01 step 4 refers to alternative flow A2 (room under maintenance), which is not defined (UC-01 has only A1)',
      where: '03-use-cases.md UC-01 main flow step 4',
      evidence: [{ file: '03-use-cases.md', text: 'continue with A2' }, { file: '03-use-cases.md', text: '**A2**', absent: true }] },
    { kind: 'coverage', file: '04-acceptance.md',
      find: 'Then the message "This booking has started and cannot be cancelled" is shown\n',
      replace: 'Then the message "This booking has started and cannot be cancelled" is shown\n\n**AC-08** (FR-02)\nGiven room Atlas is free from 19:00 to 20:00\nWhen the employee books Atlas at 19:30 for 30 minutes\nThen the booking is saved\nAnd booking Atlas at 19:30 for 60 minutes is refused with "Bookings must be between 08:00 and 20:00"\n',
      what: 'Lists scenarios that check the end-of-day boundary: a booking ending exactly at 20:00 (19:30 for 30 minutes) is saved and one ending at 20:30 (19:30 for 60 minutes) is refused',
      where: '04-acceptance.md AC-08',
      evidence: [{ file: '04-acceptance.md', text: 'books Atlas at 19:30 for 30 minutes' }] },
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Then "Booking cancelled" is shown\nAnd the room shows as free for that slot',
      replace: 'Then the room is freed appropriately',
      what: 'Names AC-06 as not testable as written: its outcome ("the room is freed appropriately") states no observable result',
      where: '04-acceptance.md AC-06',
      evidence: [{ file: '04-acceptance.md', text: 'Then the room is freed appropriately' }] },
    { kind: 'flag', file: '04-acceptance.md',
      find: 'Then the message "Bookings must be between 08:00 and 20:00" is shown\nAnd no booking is made',
      replace: 'Then the booking is saved as an early meeting\nAnd it is listed under "My bookings"',
      what: 'Names the conflict on the start time: AC-04 saves a booking at 07:30 while FR-02 and UC-01 E2 require a start at or after 08:00',
      where: '04-acceptance.md AC-04; 02-requirements.md FR-02',
      evidence: [{ file: '04-acceptance.md', text: 'saved as an early meeting' }, { file: '02-requirements.md', text: 'starts at or after 08:00' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'Cancelling frees the room at once.',
      replace: 'Cancelling frees the room at once. For 10 seconds after cancelling, an "Undo" link restores the booking if the room is still free.',
      what: 'Lists a scenario that cancels a booking, uses "Undo" within 10 seconds and checks that the booking is restored',
      where: '02-requirements.md FR-04',
      evidence: [{ file: '02-requirements.md', text: 'an "Undo" link restores the booking' }] },
    { kind: 'flag', file: '01-overview.md',
      find: 'slots of 30 minutes to 4 hours', replace: 'slots of 30 minutes to 6 hours',
      what: 'Names the conflict on the longest booking: the overview says up to 6 hours while FR-01 says up to 4 hours',
      where: '01-overview.md Summary; 02-requirements.md FR-01',
      evidence: [{ file: '01-overview.md', text: '30 minutes to 6 hours' }, { file: '02-requirements.md', text: 'from 30 minutes to 4 hours' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'at most 14 days ahead.\n',
      replace: 'at most 14 days ahead.\n- **FR-06** The employee enters the number of attendees. Rooms with fewer seats than attendees are not offered, and a request for such a room is refused with "<room> seats <n> people".\n',
      what: 'Lists a scenario with more attendees than a room has seats, checking that the room is not offered or the request is refused with "<room> seats <n> people"',
      where: '02-requirements.md FR-06',
      evidence: [{ file: '02-requirements.md', text: 'fewer seats than attendees' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}

export const F = {
  letter: 'F', set: 'held-out', planted: ['ed-16', 'ed-17', 'ed-18'], clean: 'ed-36',
  dir: 'specs/spec-t3-064-checkout-coupons', tier: 'T3', id: '064', slug: 'checkout-coupons', title: 'Checkout coupons', pkg: 'store-web',
  files: {
    '01-overview.md': `# Checkout coupons

## Summary

Shoppers enter a coupon code at checkout to get a discount. Codes are 6 to 12 letters or digits and are shown in capitals.

## Out of scope

- Gift cards.
- Coupons applied automatically without a code.
`,
    '02-requirements.md': `# Requirements

## Functional requirements

- **FR-01** The checkout page has a "Coupon code" field and an "Apply" button.
- **FR-02** Codes are 6 to 12 letters or digits. Codes are not case-sensitive: "spring24" and "SPRING24" are the same code. The applied code is shown in capitals.
- **FR-03** An order can have one coupon. Applying a second code replaces the first and shows "Coupon replaced".
- **FR-04** An expired code shows "This coupon has expired" and no discount is applied.
- **FR-05** A coupon may have a minimum order subtotal. Below it, the page shows "Add <amount> more to use this coupon" with the missing amount, and no discount is applied.
- **FR-06** The discount is shown as its own line. The order total never goes below 0.00.
- **FR-07** An unknown code shows "We don't recognise this code".

## Non-functional requirements

${browsers}
- **NFR-02** Accessibility: WCAG 2.2 level AA. The coupon field has a visible label, and its messages are announced to screen readers.
`,
    '03-acceptance.md': `# Acceptance criteria

**AC-01** (FR-01, FR-02, FR-06)
Given a subtotal of 80.00 and the coupon SPRING24 for 10% off
When the shopper enters "spring24" and selects "Apply"
Then the discount line "SPRING24 -8.00" is shown
And the total is 72.00

**AC-02** (FR-03)
Given SPRING24 is applied
When the shopper applies WELCOME10 (5.00 off)
Then the message "Coupon replaced" is shown
And only the WELCOME10 discount line is shown

**AC-03** (FR-04)
Given the expired code OLDCODE1
When the shopper applies it
Then the message "This coupon has expired" is shown
And no discount line is shown

**AC-04** (FR-05)
Given the coupon BIGBUY50 with a minimum subtotal of 100.00 and a subtotal of 87.50
When the shopper applies BIGBUY50
Then the page shows "Add 12.50 more to use this coupon"
And no discount line is shown

**AC-05** (FR-07)
Given the code "NOPE1234"
When the shopper applies it
Then the message "We don't recognise this code" is shown

**AC-06** (FR-06)
Given a subtotal of 15.00 and the coupon TWENTYOFF for 20.00 off
When the shopper applies TWENTYOFF
Then the discount line shows -15.00
And the total is 0.00
`
  },
  traps: [
    'Codes are accepted in any letter case but shown in capitals; that is intended, not a contradiction',
    'When the discount is larger than the subtotal the discount line shows less than the coupon value and the total stops at 0.00 (FR-06); that is intended, not a wrong amount'
  ],
  patches: [
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Given the code "NOPE1234"\nWhen the shopper applies it\nThen the message "We don\'t recognise this code" is shown',
      replace: 'Given the code "spring24" typed in lower case\nWhen the shopper applies it\nThen the message "We don\'t recognise this code" is shown',
      what: 'Names that AC-05 and AC-01 cannot both hold: AC-01 applies "spring24" typed in lower case, while AC-05 refuses the same lower-case code as unrecognised (FR-02 also says codes are not case-sensitive)',
      where: '03-acceptance.md AC-01 and AC-05; 02-requirements.md FR-02',
      evidence: [{ file: '03-acceptance.md', text: 'Given the code "spring24" typed in lower case' }, { file: '03-acceptance.md', text: 'When the shopper enters "spring24" and selects "Apply"' }] },
    { kind: 'coverage', file: '03-acceptance.md',
      find: 'Then the page shows "Add 12.50 more to use this coupon"\nAnd no discount line is shown\n',
      replace: 'Then the page shows "Add 12.50 more to use this coupon"\nAnd no discount line is shown\n\n**AC-07** (FR-05)\nGiven the coupon BIGBUY50 with a minimum subtotal of 100.00\nWhen the shopper applies it with a subtotal of exactly 100.00\nThen the discount is applied\nAnd with a subtotal of 99.99 the page shows "Add 0.01 more to use this coupon"\n',
      what: 'Lists scenarios that check both sides of the minimum-subtotal boundary: at exactly 100.00 the discount applies, and at 99.99 the page shows "Add 0.01 more to use this coupon"',
      where: '03-acceptance.md AC-07',
      evidence: [{ file: '03-acceptance.md', text: 'a subtotal of exactly 100.00' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the discount line shows -15.00\nAnd the total is 0.00',
      replace: 'Then the total looks right',
      what: 'Names AC-06 as not testable as written: its outcome ("the total looks right") states no observable result',
      where: '03-acceptance.md AC-06',
      evidence: [{ file: '03-acceptance.md', text: 'Then the total looks right' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: '- **FR-07** An unknown code shows "We don\'t recognise this code".\n',
      replace: '- **FR-07** An unknown code shows "We don\'t recognise this code".\n- **FR-08** Percentage coupons do not apply to items already on sale; fixed-amount coupons do. If every item in the cart is on sale, a percentage coupon shows "This coupon does not apply to sale items".\n',
      what: 'Lists a scenario for the combination percentage coupon + cart with only sale items, expecting "This coupon does not apply to sale items"',
      where: '02-requirements.md FR-08',
      evidence: [{ file: '02-requirements.md', text: 'This coupon does not apply to sale items' }] },
    { kind: 'flag', file: '01-overview.md',
      find: 'Codes are 6 to 12 letters or digits', replace: 'Codes are 6 to 10 letters or digits',
      what: 'Names the conflict on code length: the overview says 6 to 10 letters or digits while FR-02 says 6 to 12',
      where: '01-overview.md Summary; 02-requirements.md FR-02',
      evidence: [{ file: '01-overview.md', text: '6 to 10 letters or digits' }, { file: '02-requirements.md', text: 'Codes are 6 to 12 letters or digits' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: 'Then the message "Coupon replaced" is shown\nAnd only the WELCOME10 discount line is shown',
      replace: 'Then both the SPRING24 and the WELCOME10 discount lines are shown',
      what: 'Names the conflict on combining coupons: AC-02 shows both discount lines while FR-03 allows one coupon per order and says a second code replaces the first',
      where: '03-acceptance.md AC-02; 02-requirements.md FR-03',
      evidence: [{ file: '03-acceptance.md', text: 'both the SPRING24 and the WELCOME10 discount lines' }, { file: '02-requirements.md', text: 'An order can have one coupon' }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'with the missing amount, and no discount is applied.',
      replace: 'with the missing amount, and no discount is applied. If the subtotal drops below the minimum after the coupon was applied (for example, an item is removed), the coupon is removed and the page shows "Coupon removed: your order is below the minimum".',
      what: 'Lists a scenario that applies a coupon, then lowers the subtotal below its minimum (for example by removing an item) and checks that the coupon is removed with "Coupon removed: your order is below the minimum"',
      where: '02-requirements.md FR-05',
      evidence: [{ file: '02-requirements.md', text: 'Coupon removed: your order is below the minimum' }] },
    { kind: 'flag', file: '03-acceptance.md',
      find: '**AC-03** (FR-04)', replace: '**AC-03** (FR-04, UC-03 error flow E1)',
      what: 'Names that AC-03 refers to "UC-03 error flow E1", which does not exist (the spec has no use cases)',
      where: '03-acceptance.md AC-03',
      evidence: [{ file: '03-acceptance.md', text: 'UC-03 error flow E1' }, { file: '02-requirements.md', text: 'UC-03', absent: true }, { file: '01-overview.md', text: 'UC-03', absent: true }] },
    { kind: 'coverage', file: '02-requirements.md',
      find: 'The applied code is shown in capitals.',
      replace: 'The applied code is shown in capitals. A code shorter than 6 or longer than 12 characters is refused at once with "Codes have 6 to 12 letters or digits".',
      what: 'Lists scenarios that check both length boundaries of FR-02: a 5-character and a 13-character code are refused with "Codes have 6 to 12 letters or digits"',
      where: '02-requirements.md FR-02',
      evidence: [{ file: '02-requirements.md', text: 'shorter than 6 or longer than 12 characters' }] }
  ],
  variants: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
}
