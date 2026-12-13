# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 015-FR-001 | Account settings shall include a Notifications page listing every notification type with a short description. | Must |
| 015-FR-002 | For each notification type, the user shall be able to switch email delivery on or off. | Must |
| 015-FR-003 | For each notification type, the user shall be able to switch in-app delivery on or off. | Must |
| 015-FR-004 | For each notification type with email on, the user shall be able to choose "immediately" or "daily digest". | Should |
| 015-FR-005 | The daily digest shall be sent at 08:00 in the user's profile time zone and list each held notification with its time and link. | Should |
| 015-FR-006 | No digest shall be sent on a day with no held notifications. | Should |
| 015-FR-007 | Every notification email shall contain an unsubscribe link that switches email off for that notification type without signing in. | Must |
| 015-FR-008 | Security notifications (sign-in from a new device, password change) shall always be sent by email and cannot be switched off. | Must |
| 015-FR-009 | If saving preferences fails, the page shall keep the user's unsaved choices and show "Could not save - try again". | Must |
| 015-FR-010 | New users shall start with every type on for both channels, set to "immediately". | Must |
| 015-FR-011 | Existing users shall keep their current delivery for every type until they change a preference. | Must |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 015-NFR-001 | Performance | The preference check shall not delay notification sending noticeably. | Added latency per send at the 95th percentile under 20 ms | Compare send-latency traces for one week before and after release |
| 015-NFR-002 | Reliability | Preference changes shall take effect for the next notification sent. | 100% of sends after a saved change follow the new setting | Automated test that saves a change and triggers each type |
| 015-NFR-003 | Accessibility | The Notifications page shall be usable with a keyboard and a screen reader. | WCAG 2.2 AA, zero failures | Audit with axe and a manual screen-reader pass |
