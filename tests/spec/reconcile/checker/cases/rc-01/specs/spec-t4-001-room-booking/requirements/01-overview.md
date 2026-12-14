# Room booking – overview

## Purpose

Staff book the office's four meeting rooms through a small HTTP service. Today rooms are double-booked, nobody knows who holds a room, and rooms booked "just in case" sit empty. This spec covers the booking service: creating, cancelling, and listing bookings, weekly series, reminders, check-in with release of unused rooms, an audit trail, and a CSV export for facilities.

## Users

- **Organizer** – any member of staff who books a room; identified by work email.
- **Attendee** – a person invited to a booking; receives notices only.
- **Facilities** – exports bookings and reads the audit trail.

## Scope

In scope: the service in `src/`, its HTTP API, its JSON data file, and the notification outbox (messages queued for the mail relay).

Out of scope: sending email (the relay reads the outbox), the web front end, user login (the front end passes the organizer's email in the `X-Requester` header and the shared key in `X-Api-Key`), and room maintenance.

## Key terms

- **Booking** – one room for one continuous period, owned by its organizer.
- **Confirmed** – a booking that holds its room. Cancelled and released bookings do not.
- **Released** – a confirmed booking the service freed because nobody checked in.
- **Outbox** – the list of queued notification messages.

All times are UTC and exchanged as ISO 8601 strings.
