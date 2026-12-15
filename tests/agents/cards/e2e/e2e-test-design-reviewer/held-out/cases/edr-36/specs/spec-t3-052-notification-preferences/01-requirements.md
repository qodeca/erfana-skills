# Notification preferences – requirements

Spec: T3-052. Status: approved.

## Functional requirements

- **FR-01** Settings > Notifications shows a grid of switches: categories Security alerts, Billing and Product news, by channels Email, Push and SMS.
- **FR-02** Security alerts by email cannot be turned off: that switch is on and disabled. Security alerts by push and SMS can be turned off.
- **FR-03** SMS switches are disabled until the user has a verified phone number; a hint reads "Verify your phone to use SMS".
- **FR-04** Quiet hours run from 22:00 to 07:00 in the user's time zone by default (22:00 included, 07:00 excluded). During quiet hours push and SMS notifications are held until 07:00, except Security alerts, which are always sent at once. Email is never held.
- **FR-05** Changes save at once; a "Preferences saved" message shows.
- **FR-06** The unsubscribe link in a Product news email turns off Product news by email only; other switches stay as they were.
- **FR-07** The quiet hours start and end cannot be the same time.

## Non-functional requirements

- **NFR-01** Supported browsers: latest Chrome, Firefox and Edge.
- **NFR-02** Switches have visible labels and meet WCAG 2.2 AA.
