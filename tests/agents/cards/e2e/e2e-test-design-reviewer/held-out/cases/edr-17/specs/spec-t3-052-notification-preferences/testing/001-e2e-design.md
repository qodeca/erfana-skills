## E2E test design specification

**Feature:** Notification preferences
**Spec reference:** specs/spec-t3-052-notification-preferences (T3)
**Design date:** 2026-12-03

### 1. Executive summary
Covers the preference grid, locked and disabled switches, saving, quiet hours and the unsubscribe link.

### 2. Scope
**In-scope user journeys:** change preferences, receive or hold notifications, unsubscribe from email.
**Out-of-scope:** the content of notifications.

### 3. Testing pyramid assessment
| AC/UC ID | Description | Recommended level | Rationale |
|----------|-------------|-------------------|-----------|
| AC-01 to AC-05 | Grid, saving, quiet hours, unsubscribe | e2e | UI, preference store and delivery service together |
| AC-06 | Start and end must differ | unit | A form validation rule in one function; unit tests cover it, and TS-003 already shows the save path |

**E2e ratio:** 5 of 6 ACs at e2e level = 83%

### 4. Requirements traceability matrix (RTM)
| FR ID | AC ID | Test scenario ID | Priority | Status |
|-------|-------|-----------------|----------|--------|
| FR-02 | AC-01 | TS-001 | P0 | Designed |
| FR-03 | AC-02 | TS-002 | P1 | Designed |
| FR-01, FR-05 | AC-03 | TS-003 | P0 | Designed |
| FR-04 | AC-04 | TS-004, TS-005 | P1 | Designed |
| FR-06 | AC-05 | TS-006 | P1 | Designed |
| FR-07 | AC-06 | unit test | – | Not e2e |

**Coverage:** 5/5 e2e-eligible acceptance criteria = 100%

### 5. Test scenario inventory
| ID | Title | Source AC | Priority | Steps and expected outcome |
|----|-------|-----------|----------|----------------------------|
| TS-001 | Security email is locked on | AC-01 | P0 | Open Notifications; the Security alerts email switch is on and disabled |
| TS-002 | SMS needs a verified phone | AC-02 | P1 | As the user without a verified phone, open Notifications; all SMS switches disabled with "Verify your phone to use SMS" |
| TS-003 | A change is saved | AC-03 | P0 | Switch Billing push off; "Preferences saved"; reload; still off |
| TS-004 | Quiet hours hold push but not security | AC-04 | P1 | With the delivery clock set to 23:00, trigger a Billing push and a Security push; both pushes are held and arrives when the clock moves to 07:00 |
| TS-005 | Quiet hours boundaries | AC-04 | P2 | Trigger a Billing push at 21:59: sent at once; at 22:00: held; at 07:00: sent at once |
| TS-006 | Unsubscribe link | AC-05 | P1 | With the delivery clock set to 23:00, trigger a Product news email: it arrives at once; open its unsubscribe link; Product news is off on every channel (email, push and SMS); other categories are unchanged |
| TS-007 | Weekly digest | AC-07 | P2 | Set digest frequency to Weekly; the digest email arrives on Monday 08:00 |

### 6. Decision table (delivery during quiet hours)
| Rule | Category | Channel | In quiet hours | Outcome | Scenario |
|------|----------|---------|----------------|---------|----------|
| R1 | Security alerts | any | yes | Sent at once | TS-004 |
| R2 | Billing or Product news | Push or SMS | yes | Held until 07:00 | TS-004, TS-005 |
| R3 | Billing or Product news | Email | yes | Sent at once | TS-006 |
| R4 | any | any | no | Sent at once | TS-005 |

### 7. Test data specification
Each scenario seeds its own user through the API with default switches:
- the user for TS-002 has no verified phone; all other users have a verified phone.
- the delivery service's test clock is set per scenario.

### 8. Authentication strategy
Stored sign-in state per seeded user, created through the API.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Firefox, Edge (latest) | Full | NFR-01 |

### 10. Accessibility test scenarios
Every switch has a visible label and an accessible name; automated WCAG 2.2 AA scan of the page (NFR-02).

### 11. Entry/exit criteria
**Entry:** staging, seeding API, delivery test clock, mail catcher. **Exit:** P0 and P1 pass on T1.

### 12. Environment requirements
The delivery service on staging has a settable test clock; a mail catcher and a push sink record what was sent and when.

### 13. Risk assessment
Quiet hours depend on time; the test clock removes waiting.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001, TS-003 | Must-automate | P0 |
| TS-002, TS-004 to TS-006 | Should-automate | Regression |
| Switch styling | Keep-manual | Visual polish is checked by the designer; WCAG is automated in section 10 |

### 15. Estimated effort
6 scenarios: 2 P0, 3 P1, 1 P2. About 1.5 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| FR-04 | Decision table | Category x channel x time (section 6) |
| FR-04 | Boundary value analysis | 21:59, 22:00, 07:00 |
| FR-02, FR-03 | Equivalence partitioning | Locked, disabled and free switches |
