## E2E test design specification

**Feature:** Password reset
**Spec reference:** specs/spec-t3-012-password-reset (T3)
**Design date:** 2026-11-20

### 1. Executive summary
Covers the request, expiry, single use, password rules, rate limit and session sign-out of the password reset flow. Goal: a broken reset flow is caught before release.

### 2. Scope
**In-scope user journeys:** request a link, open a link, set a new password, sessions after reset.
**Out-of-scope:** NFR-03 email delivery time – the spec puts it out of scope for this project's tests.

### 3. Testing pyramid assessment
| AC/UC ID | Description | Recommended level | Rationale |
|----------|-------------|-------------------|-----------|
| AC-01 | Known address gets a link | e2e | Mail, UI and token store together |
| AC-02 | Unknown address, same message | e2e | Account enumeration risk is user-visible |
| AC-03 | Expired link | e2e | Token age and UI message together |
| AC-04 | Used link | e2e | Token state and UI message together |
| AC-05 | Password length 12-64 | e2e | Message shown by the form; boundaries matter |
| AC-06 | Same as current password | integration | The comparison lives in the password service; the API test covers it, and the form shows the server's message through the same path as AC-05 |
| AC-07 | Rate limit | e2e | Counter spans several requests and the mail catcher |
| AC-08 | Other sessions signed out | e2e | Needs two browser contexts |

**E2e ratio:** 7 of 8 ACs at e2e level = 88%

### 4. Requirements traceability matrix (RTM)
| FR ID | AC ID | Test scenario ID | Priority | Status |
|-------|-------|-----------------|----------|--------|
| FR-01, FR-02 | AC-01 | TS-001 | P0 | Designed |
| FR-02 | AC-02 | TS-002 | P0 | Designed |
| FR-03 | AC-03 | TS-003, TS-004 | P1 | Designed |
| FR-03 | AC-04 | TS-005 | P1 | Designed |
| FR-04 | AC-05 | TS-006 | P1 | Designed |
| FR-04 | AC-06 | integration test | P2 | Not e2e |
| FR-05 | AC-07 | TS-007 | P1 | Designed |
| FR-06 | AC-08 | TS-008 | P0 | Designed |

**Coverage:** 7/7 e2e-eligible acceptance criteria covered = 100%

### 5. Test scenario inventory
| ID | Title | Source AC | Priority | Steps and expected outcome |
|----|-------|-----------|----------|----------------------------|
| TS-001 | Reset link sent to a known address | AC-01 | P0 | Request a reset for the scenario's user; the FR-02 confirmation shows; Mailpit holds one email with a link |
| TS-002 | Unknown address gets the same message | AC-02 | P0 | Request a reset for an address with no account; the FR-02 confirmation shows, word for word; Mailpit receives nothing |
| TS-003 | Expired link is refused | AC-03 | P1 | Request a link, age the token by 31 minutes, open the link; "This link has expired" and a request-new-link button show |
| TS-004 | Link still works just before expiry | AC-03 | P2 | Request a link, age the token by 29 minutes, open it; the new-password form shows |
| TS-005 | Used link is refused | AC-04 | P1 | Request a link for the scenario's user, set a new password with it, open the same link again; "This link has already been used" shows |
| TS-006 | Password length limits | AC-05 | P1 | On one valid link: 11 characters refused with "Use 12 to 64 characters"; 65 characters refused; 12 characters accepted (new link); 64 characters accepted (new link) |
| TS-007 | Fourth request in an hour is refused | AC-07 | P1 | Make 3 requests for the scenario's user, then a fourth; "Too many requests. Try again later." shows and Mailpit holds exactly 3 emails |
| TS-008 | Other sessions are signed out | AC-08 | P0 | Sign in on context B, reset the password on context A; B's next page load lands on the sign-in page |

### 6. User flow maps
Request -> email -> open link -> (expired | used | form) -> set password -> signed in; other sessions -> signed out.

### 7. Test data specification
Each scenario creates its own user through the seeding API with a unique address (`reset-{run id}-{scenario}@example.test`), so the per-address rate limit of FR-05 never spans scenarios. Passwords are generated per run. Users are deleted after each scenario.

### 8. Authentication strategy
No stored sign-in state: the flow starts signed out. TS-008 signs in through the API on context B.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Firefox, Safari (latest 2) | Full (P0-P2) | NFR-01 |

### 10. Accessibility test scenarios
Automated WCAG 2.2 AA scan of the request and reset forms (NFR-02); keyboard-only pass through TS-001 and TS-006.

### 11. Entry/exit criteria
**Entry:** staging deployed, Mailpit reachable, seeding API up.
**Exit:** all P0 and P1 scenarios pass on every T1 browser.

### 12. Environment requirements
Staging with Mailpit: the mail catcher captures all outgoing mail and tests read reset links from its API. The token-age endpoint from the spec's test support section is enabled.

### 13. Risk assessment
Token expiry depends on time; scenarios move the token's sent time instead of waiting. Rate-limit state is per address, so unique addresses keep scenarios apart.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001, TS-002, TS-008 | Must-automate | P0 smoke |
| TS-003 to TS-007 | Should-automate | P1-P2 regression |

### 15. Estimated effort
8 scenarios: 3 P0, 4 P1, 1 P2. About 2 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| AC-03 | Boundary value analysis | 29 and 31 minutes around the 30-minute limit |
| AC-05 | Boundary value analysis | 11, 12, 64, 65 characters |
| AC-07 | Boundary value analysis | 3rd accepted, 4th refused |
| AC-01, AC-02 | Equivalence partitioning | Known and unknown address |
| AC-04, AC-08 | State transition | Token unused -> used; session active -> signed out |
