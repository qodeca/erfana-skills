# Notification preferences – acceptance criteria

- **AC-01** Given the Notifications page, when it opens, then the Security alerts email switch is on and disabled.
- **AC-02** Given a user with no verified phone, when the page opens, then all SMS switches are disabled with the hint "Verify your phone to use SMS".
- **AC-03** Given Billing push is on, when it is switched off, then "Preferences saved" shows and the switch is still off after a reload.
- **AC-04** Given quiet hours 22:00-07:00, when a Billing push is triggered at 23:00, then it arrives at 07:00; a Security push at 23:00 arrives at once.
- **AC-05** Given a Product news email, when its unsubscribe link is opened, then Product news email is off and every other switch is unchanged.
- **AC-06** Given the quiet hours form, when start and end are the same, then "Start and end must differ" shows and nothing is saved.
