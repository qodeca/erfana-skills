## E2E test design specification

**Feature:** Class booking
**Spec reference:** specs/spec-t4-047-class-booking (T4)
**Design date:** 2026-12-01

### 1. Executive summary
Covers booking, waitlist, the booking limit, free and late cancellation, and roster privacy.

### 2. Scope
**In-scope user journeys:** UC-01, UC-02, roster view.
**Out-of-scope:** payments for credits.

### 3. Testing pyramid assessment
| AC/UC ID | Description | Recommended level | Rationale |
|----------|-------------|-------------------|-----------|
| AC-01 to AC-06, AC-08 | Booking, waitlist, cancellation, privacy | e2e | UI, booking service and credits together |
| AC-07 | Times in studio time zone | unit | One formatting function used by every screen; unit tests cover several zones and DST changes cheaply |

**E2e ratio:** 7 of 8 ACs at e2e level = 88%

### 4. Requirements traceability matrix (RTM)
| FR ID | AC / UC flow | Test scenario ID | Priority | Status |
|-------|--------------|-----------------|----------|--------|
| FR-01 | AC-01, UC-01 main | TS-001 | P0 | Designed |
| FR-02 | AC-02, UC-01 A1 | TS-002 | P1 | Designed |
| FR-02 | AC-03 | TS-003 | P1 | Designed |
| FR-03 | AC-05, UC-02 main | TS-004 | P0 | Designed |
| FR-04 | AC-04, UC-01 E1 | TS-005 | P1 | Designed |
| FR-03 | AC-05, UC-02 A1 | TS-006 | P1 | Designed |
| FR-03 | AC-06, UC-02 E1 | TS-007 | P2 | Designed |
| FR-05 | AC-08 | TS-008 | P1 | Designed |
| FR-06 | AC-07 | unit test | – | Not e2e |

**Coverage:** 7/7 e2e-eligible ACs and 6/6 use case flows = 100%

### 5. Test scenario inventory
| ID | Title | Source | Priority | Steps and expected outcome |
|----|-------|--------|----------|----------------------------|
| TS-001 | Book a class | AC-01, UC-01 main | P0 | Seed a class with 5 free seats; book it; "Booked", 4 free seats |
| TS-002 | Join a waitlist | AC-02, UC-01 A1 | P1 | Seed a full class (12 bookings by seeded members); join the waitlist; "Waitlisted, position 1" |
| TS-003 | Waitlist promotion | AC-03 | P1 | Seed a full class with one waitlisted member; a booked member cancels; the waitlisted member's class shows "Booked" and the mail catcher holds her email |
| TS-004 | Free cancellation | AC-05, UC-02 main | P0 | Cancel a booking at 12 hours 1 minute before the start: no credit is taken; at exactly 12 hours before the start: one credit is taken |
| TS-005 | Booking limit | AC-04, UC-01 E1 | P1 | Seed a member with 3 future bookings; book a fourth class; "You can hold up to 3 bookings" |
| TS-006 | Late cancellation fee | AC-05, UC-02 A1 | P1 | Cancel a booking 11 hours 59 minutes before the start; the dialog names the one-credit fee; confirm; one credit taken |
| TS-007 | Cancel a class tomorrow | AC-06, UC-02 E1 | P2 | Seed a booking for a class starting in 30 hours; cancel it; no credit is taken |
| TS-008 | Members do not see names | AC-08 | P1 | As a member, open a seeded class; seat count and the names of booked members. As the instructor, the same class lists the names |

### 6. User flow maps
Book: class -> (Booked | Join waitlist | limit reached). Cancel: booking -> (free | fee dialog -> credit taken | not shown after start).

### 7. Test data specification
Each scenario seeds its own studio, classes, members and bookings through the seeding API; start times are set relative to now. Members get 5 credits.

### 8. Authentication strategy
Stored sign-in state per seeded member and instructor, created through the API.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Safari iOS (latest) | Full | NFR-01 |

### 10. Accessibility test scenarios
The fee dialog takes focus and can be confirmed or dismissed by keyboard.

### 11. Entry/exit criteria
**Entry:** staging, seeding API, mail catcher. **Exit:** P0 and P1 pass on T1.

### 12. Environment requirements
The seeding API can create classes with any start time, including start times in the past, and bookings for them. A mail catcher receives all email.

### 13. Risk assessment
Time windows are tested by seeding start times relative to now, never by waiting.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001, TS-004 | Must-automate | P0 |
| TS-002, TS-003, TS-005 to TS-008 | Should-automate | Regression |
| Schedule calendar look | Keep-manual | Visual layout is reviewed by the designer each release; no spec rule to assert |

### 15. Estimated effort
8 scenarios: 2 P0, 5 P1, 1 P2. About 2 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| FR-03 | Boundary value analysis | Exactly 12 hours, 1 minute either side |
| FR-04 | Boundary value analysis | 3 held, 4th refused |
| FR-02, FR-03 | State transition | Booked -> cancelled; waitlisted -> booked |
| UC-01, UC-02 | Use case testing | Main, alternative and error flows |
