# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 063-AC-001 | Cancel from the list | 063-FR-001, 063-FR-005 |
| 063-AC-002 | 24-hour window | 063-FR-002 |
| 063-AC-003 | Slot freed | 063-FR-003 |
| 063-AC-004 | Cancellation email | 063-FR-004 |
| 063-AC-005 | Failure keeps the booking | 063-FR-006 |
| 063-AC-006 | Schedule mark | 063-FR-007 |
| 063-AC-007 | No double booking | 063-NFR-001 |
| 063-AC-008 | Keyboard and screen reader | 063-NFR-002 |

## Detailed Test Cases

### 063-AC-001: Cancel from the list

**Tests:** 063-FR-001, 063-FR-005

**Given** an appointment in 3 days, **when** the patient clicks Cancel and confirms, **then** it leaves the upcoming list; choosing "Keep appointment" in the confirmation instead changes nothing.

**Checked by:** automated test `tests/e2e/cancel-appointment.spec.ts`

### 063-AC-002: 24-hour window

**Tests:** 063-FR-002

**Given** appointments starting in 24 hours 1 minute and in 23 hours 59 minutes, **when** the page loads, **then** Cancel is enabled for the first and disabled with "Call the clinic to cancel" for the second.

**Checked by:** automated test `tests/appointments/cancel-window.test.ts`, with a fixed clock

### 063-AC-003: Slot freed

**Tests:** 063-FR-003

**Given** a cancelled 10:00 slot with Dr Ilic, **when** another patient searches that day, **then** 10:00 with Dr Ilic is offered.

**Checked by:** automated test `tests/appointments/slot-release.test.ts`

### 063-AC-004: Cancellation email

**Tests:** 063-FR-004

**Given** a cancelled appointment on 2 December at 09:30 with Dr Ilic, **when** the cancellation is made, **then** the patient receives an email naming 2 December, 09:30, and Dr Ilic.

**Checked by:** automated test `tests/appointments/cancel-email.test.ts`, against the test mail catcher

### 063-AC-005: Failure keeps the booking

**Tests:** 063-FR-006

**Given** the booking service returns an error, **when** the patient confirms a cancellation, **then** the appointment stays in the upcoming list and "Could not cancel - call the clinic" shows.

**Checked by:** automated test `tests/e2e/cancel-failure.spec.ts`, with the booking service stubbed to fail

### 063-AC-006: Schedule mark

**Tests:** 063-FR-007

**Given** an appointment cancelled online, **when** reception opens that day's schedule, **then** its row shows "Cancelled by patient".

**Checked by:** named person – Halina Wrona (reception manager) checks the schedule in the pilot clinic on the first three days and records the result

### 063-AC-007: No double booking

**Tests:** 063-NFR-001

**Steps:** two patients try to book the same freed slot at the same moment, 200 times; at most one booking succeeds each time.

**Checked by:** property test – 200 concurrent booking pairs (`tests/appointments/concurrent-booking.test.ts`), and the nightly query `reports/double-bookings.sql` returns no rows in production

### 063-AC-008: Keyboard and screen reader

**Tests:** 063-NFR-002

**Steps:** run axe on My appointments (zero failures) and cancel an appointment with the keyboard and VoiceOver only.

**Checked by:** automated axe check in the CI job `a11y`, plus a VoiceOver pass by Jonas Berg (accessibility specialist)

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Pilot clinic used the feature for one week with no double booking
- [ ] Reception staff briefed
- [ ] Patient help page updated
