# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 063-FR-001 | A patient shall be able to cancel an upcoming appointment from the My appointments page. | Must |
| 063-FR-002 | Cancelling shall be allowed until 24 hours before the appointment starts; after that the Cancel button shall be disabled with the text "Call the clinic to cancel". | Must |
| 063-FR-003 | The cancelled slot shall become bookable by other patients at once. | Must |
| 063-FR-004 | The patient shall receive a cancellation email with the appointment's date, time, and doctor. | Must |
| 063-FR-005 | The patient shall be asked to confirm before the cancellation is made. | Must |
| 063-FR-006 | If cancelling fails, the appointment shall stay booked and the page shall show "Could not cancel - call the clinic". | Must |
| 063-FR-007 | The clinic's daily schedule shall mark appointments cancelled online as "Cancelled by patient". | Should |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 063-NFR-001 | Reliability | A freed slot shall never be booked by two patients. | Zero slots booked by two patients | Nightly database query `reports/double-bookings.sql` |
| 063-NFR-002 | Accessibility | Cancelling shall be possible with a keyboard and a screen reader. | WCAG 2.2 AA, zero failures | axe audit and a manual VoiceOver pass |
