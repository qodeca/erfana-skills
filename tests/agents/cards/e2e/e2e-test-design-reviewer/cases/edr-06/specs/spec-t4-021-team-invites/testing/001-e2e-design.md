## E2E test design specification

**Feature:** Team invites
**Spec reference:** specs/spec-t4-021-team-invites (T4)
**Design date:** 2026-11-18

### 1. Executive summary
Covers inviting, accepting and removing members, the seat limit and role permissions.

### 2. Scope
**In-scope user journeys:** UC-01, UC-02, UC-03; role checks on documents (FR-06).
**Out-of-scope:** the look of the invite email (NFR-02) – see section 14.

### 3. Testing pyramid assessment
| AC/UC ID | Description | Recommended level | Rationale |
|----------|-------------|-------------------|-----------|
| AC-01 to AC-08 | Invite, accept, limits, roles | e2e | Each crosses UI, permissions and the members store |
| UC-01 E2 | Address format | unit | A pure validator shared with sign-up; the sign-up e2e suite already shows its inline message |

### 4. Requirements traceability matrix (RTM)
| FR ID | AC / UC flow | Test scenario ID | Priority | Status |
|-------|--------------|-----------------|----------|--------|
| FR-01 | AC-01, UC-01 main | TS-001 | P0 | Designed |
| FR-02 | AC-02 | TS-002 | P1 | Designed |
| FR-04 | AC-03, UC-01 E1 | TS-003 | P1 | Designed |
| FR-01 | AC-08, UC-01 A1 | TS-004 | P2 | Designed |
| FR-01 | AC-04, UC-02 main | TS-005 | P0 | Designed |
| FR-01 | UC-02 A1 | TS-006 | P2 | Designed |
| FR-03 | AC-05, UC-02 E1 | TS-007 | P1 | Designed |
| FR-06 | AC-06 | TS-008 | P0 | Designed |
| FR-05 | UC-03 main | TS-009 | P1 | Designed |
| FR-05 | AC-07, UC-03 E1 | TS-010 | P1 | Designed |
| – | UC-01 E2 | unit test | – | Not e2e |

**Coverage:** 8/8 ACs; 8 of 9 use case flows at e2e (UC-01 E2 at unit, see section 3) = 89%

### 5. Test scenario inventory
| ID | Title | Source | Priority | Steps and expected outcome |
|----|-------|--------|----------|----------------------------|
| TS-001 | Admin invites an Editor | AC-01, UC-01 main | P0 | As an Admin, invite a new address as Editor; the list shows it Pending with role Editor |
| TS-002 | Editor cannot invite | AC-02 | P1 | As an Editor, open Members; no Invite button |
| TS-003 | Seat limit blocks a new invite | AC-03, UC-01 E1 | P1 | With 24 members and 1 pending invite, open the invite form: "Member limit reached", Send disabled. Boundary: with 24 members and no pending invite, the invite is refused (25th seat) |
| TS-004 | Inviting a current member | AC-08, UC-01 A1 | P2 | Invite the address of a seeded member; "This person is already a member", no new Pending row |
| TS-005 | Invitee joins with the invited role | AC-04, UC-02 main | P0 | Seed a Viewer invite, open its link, sign up with the invited address; the workspace opens with role Viewer |
| TS-006 | Invite opened while signed in as someone else | UC-02 A1 | P2 | Seed an invite, sign in as another user, open the link; "This invite is for {address}" with Switch account |
| TS-007 | Expired invite | AC-05, UC-02 E1 | P1 | Seed an invite sent 7 days and 1 minute ago, open its link; "This invite has expired. Ask an admin for a new one." |
| TS-008 | Viewer cannot delete a document | AC-06 | P0 | As a Viewer, open a seeded document; no Delete action; a DELETE request returns 403 |
| TS-009 | Owner removes an Admin | UC-03 main | P1 | As the Owner, remove the Admin who joined in TS-005; the row disappears and that Admin's next request is refused |
| TS-010 | Admin cannot remove an Admin | AC-07, UC-03 E1 | P1 | As an Admin, remove another seeded Admin; the row disappears |

### 6. User flow maps
Invite: Members -> form -> Pending | already member | limit reached. Accept: link -> (expired | wrong account | sign in) -> workspace.

### 7. Test data specification
Each scenario seeds its own workspace through the API with the members, invites and documents it needs; addresses carry the run id. Invite send times are set by the seeding API. Workspaces are deleted after each scenario.

### 8. Authentication strategy
One stored sign-in state per role (Owner, Admin, Editor, Viewer) per workspace, created through the API.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Edge, Firefox (latest) | Full (P0-P2) | NFR-01 |

### 10. Accessibility test scenarios
Automated WCAG scan of Members and the invite form; keyboard-only run of TS-001.

### 11. Entry/exit criteria
**Entry:** staging deployed, seeding API up.
**Exit:** P0 and P1 pass on all T1 browsers.

### 12. Environment requirements
Staging with the seeding API and a mail catcher for invite links.

### 13. Risk assessment
Seat counts depend on seeded data; each scenario owns its workspace so counts are exact.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001, TS-005, TS-008 | Must-automate | P0 smoke |
| TS-002 to TS-004, TS-006, TS-007, TS-009, TS-010 | Should-automate | Regression |
| Invite email layout (NFR-02) | Keep-manual | Marketing signs it off by eye each release; a pixel check would break on every copy change |

### 15. Estimated effort
10 scenarios: 3 P0, 5 P1, 2 P2. About 3 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| FR-04 | Boundary value analysis | 25th seat allowed, 26th refused |
| FR-03 | Boundary value analysis | Just past 7 days |
| FR-02, FR-05, FR-06 | Decision table | Role x action |
| UC-01 to UC-03 | Use case testing | Main, alternative and error flows |
