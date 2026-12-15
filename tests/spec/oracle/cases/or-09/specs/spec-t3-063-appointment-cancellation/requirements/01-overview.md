# Overview

## Purpose

Patients can only cancel an appointment by phone, so reception spends an hour a day on cancellation calls and many slots go unused. This feature lets patients cancel their own appointments online.

## Scope

### In Scope

- Cancelling from the My appointments page
- The 24-hour cancellation window
- Freeing the slot for other patients
- Cancellation emails and the clinic schedule

### Out of Scope

- Rescheduling to another slot
- Cancellation fees
- Cancelling by text message

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer cancellation calls | Cancellation calls logged by reception per day | Down from 25 to under 10 within 60 days |
| Freed slots reused | Share of patient-cancelled slots booked again | 50% within 60 days |

## Context

Appointments and slots live in the existing booking service; the patient portal already lists upcoming appointments. The spec is T3 rather than T2 because it touches the patient portal, the booking service, email, and the clinic schedule, and its criteria must trace to tests.
