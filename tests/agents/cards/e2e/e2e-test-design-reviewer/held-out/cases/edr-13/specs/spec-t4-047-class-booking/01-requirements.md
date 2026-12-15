# Class booking – requirements

Spec: T4-047. Status: approved.

## Changes

- 2026-09-20: the free cancellation window was shortened from 24 hours to 12 hours (FR-03).

## Functional requirements

- **FR-01** A member books a seat in a class. A class has 12 seats.
- **FR-02** When a class is full, a member can join its waitlist. When a booked member cancels, the first person on the waitlist gets the seat automatically and is emailed.
- **FR-03** Cancelling 12 hours or more before the class starts is free. Cancelling later costs one class credit, after a confirmation dialog that names the fee. A class that has started cannot be cancelled.
- **FR-04** A member can hold at most 3 future bookings.
- **FR-05** Instructors see the class roster. Members see only the seat count, never other members' names.
- **FR-06** All times show in the studio's time zone.

## Non-functional requirements

- **NFR-01** Supported browsers: latest Chrome and Safari on iOS.
