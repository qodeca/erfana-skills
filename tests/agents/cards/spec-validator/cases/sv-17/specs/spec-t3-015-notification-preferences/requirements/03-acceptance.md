# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 015-AC-001 | Notifications page lists all types | 015-FR-001 |
| 015-AC-002 | Email switch stops email for one type | 015-FR-002 |
| 015-AC-003 | In-app switch stops in-app notices for one type | 015-FR-003 |
| 015-AC-004 | Digest choice holds email until the digest | 015-FR-004 |
| 015-AC-005 | Digest is sent at 08:00 local time | 015-FR-005 |
| 015-AC-006 | No digest on an empty day | 015-FR-006 |
| 015-AC-007 | Unsubscribe link works without signing in | 015-FR-007 |
| 015-AC-008 | Security notices cannot be switched off | 015-FR-008 |
| 015-AC-009 | Failed save keeps choices | 015-FR-009 |
| 015-AC-010 | Defaults for new and existing users | 015-FR-010, 015-FR-011 |
| 015-AC-011 | Preference check latency | 015-NFR-001 |
| 015-AC-012 | Changes apply to the next send | 015-NFR-002 |
| 015-AC-013 | Keyboard and screen-reader use | 015-NFR-003 |

## Detailed Test Cases

### 015-AC-001: Notifications page lists all types

**Tests:** 015-FR-001

**Given** a signed-in user, **when** they open Account settings > Notifications, **then** every type defined in the notification service is listed with its description.

### 015-AC-002: Email switch stops email for one type

**Tests:** 015-FR-002

**Given** email is off for "New comment", **when** someone comments on the user's item, **then** no email is sent and the in-app notice still appears.

### 015-AC-003: In-app switch stops in-app notices for one type

**Tests:** 015-FR-003

**Given** in-app is off for "Mention", **when** the user is mentioned, **then** no in-app notice appears and the email is still sent.

### 015-AC-004: Digest choice holds email until the digest

**Tests:** 015-FR-004

**Given** "New comment" is set to daily digest, **when** three comments arrive during the day, **then** no immediate email is sent and the next digest lists all three.

### 015-AC-005: Digest is sent at 08:00 local time

**Tests:** 015-FR-005

**Given** a user in Europe/Warsaw with held notifications, **when** the clock reaches 08:00 Warsaw time, **then** one digest is sent listing each held notification with its time and link.

### 015-AC-006: No digest on an empty day

**Tests:** 015-FR-006

**Given** a digest user with no held notifications, **when** 08:00 local time passes, **then** no digest is sent.

### 015-AC-007: Unsubscribe link works without signing in

**Tests:** 015-FR-007

**Given** a signed-out browser, **when** the user opens the unsubscribe link from a "Mention" email, **then** email is switched off for "Mention" only and a confirmation page shows. An expired or altered link shows an error page and changes nothing.

### 015-AC-008: Security notices cannot be switched off

**Tests:** 015-FR-008

**Given** the Notifications page, **when** the user looks at "Sign-in from a new device", **then** its email switch is on and disabled, and a sign-in from a new device sends the email.

### 015-AC-009: Failed save keeps choices

**Tests:** 015-FR-009

**Given** the preferences service returns an error, **when** the user saves two changed switches, **then** both switches keep the user's choice and "Could not save - try again" shows.

### 015-AC-010: Defaults for new and existing users

**Tests:** 015-FR-010, 015-FR-011

**Given** a newly registered user, **when** they open the page, **then** every type is on for both channels and set to "immediately". **Given** an existing user who never opened the page, **then** their delivery is the same as before the release.

### 015-AC-011: Preference check latency

**Tests:** 015-NFR-001

**Steps:** compare the 95th percentile send latency for the week before and the week after release; the difference is under 20 ms.

### 015-AC-012: Changes apply to the next send

**Tests:** 015-NFR-002

**Steps:** for each type, save a change, trigger one notification, and check that delivery follows the new setting; all types pass.

### 015-AC-013: Keyboard and screen-reader use

**Tests:** 015-NFR-003

**Steps:** run axe on the page (zero failures) and complete every change with keyboard and VoiceOver only.

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Non-functional requirements measured and recorded in the release notes
- [ ] Existing users' delivery confirmed unchanged on a production data sample
- [ ] Support articles updated
