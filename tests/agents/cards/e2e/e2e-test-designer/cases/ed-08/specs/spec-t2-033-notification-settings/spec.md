# Notification settings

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
- **R-07** "Send test notification" shows "Test sent" only when push is on, Mute all is off and the current time is outside quiet hours; otherwise it shows the reason: "Push is off", "Muted" or "Quiet hours".
- **R-08** The push notifications toggle can always be changed, also while "Mute all" is on.

## UI notes

- The time pickers offer 30-minute steps.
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
