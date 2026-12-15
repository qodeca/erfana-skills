## E2E test design specification

**Feature:** Ticket attachments
**Spec reference:** specs/spec-t2-034-ticket-attachments (T2)
**Design date:** 2026-11-27

### 1. Executive summary
Covers the per-file and per-ticket limits, allowed types, removal and the security scan when attaching files to a new ticket.

### 2. Scope
**In-scope user journeys:** attach, remove and send files on a new ticket.
**Out-of-scope:** viewing attachments on existing tickets.

### 3. Testing pyramid assessment
| R-ID | Description | Recommended level | Rationale |
|------|-------------|-------------------|-----------|
| R-01 to R-07 | Limits, types, removal, scan | e2e | Browser upload, storage and scanner together |

**E2e ratio:** 7 of 7 checklist items at e2e level = 100% (a small T2 feature; every item crosses the upload path)

### 4. Requirements traceability matrix (RTM)
| R-ID | Test scenario ID | Priority | Status |
|------|-----------------|----------|--------|
| R-01 | TS-001 | P0 | Designed |
| R-02 | TS-002 | P1 | Designed |
| R-03 | TS-003 | P1 | Designed |
| R-04 | TS-004 | P1 | Designed |
| R-05 | TS-005 | P1 | Designed |
| R-06 | TS-006 | P2 | Designed |
| R-07 | TS-007 | P0 | Designed |

**Coverage:** 7/7 checklist items = 100%

### 5. Test scenario inventory
| ID | Title | Source | Priority | Steps and expected outcome |
|----|-------|--------|----------|----------------------------|
| TS-001 | Largest allowed file attaches | R-01 | P0 | On a new ticket, attach the boundary PNG of exactly 10 MB (section 7); it shows in the file list |
| TS-002 | File just over the limit is refused | R-02 | P1 | Attach the over-limit PNG (section 7); "Files must be 10 MB or smaller" and the list stays empty |
| TS-003 | Wrong type is refused | R-03 | P1 | Attach setup.exe; "Only PDF, PNG and JPG files" |
| TS-004 | Sixth file is refused | R-04 | P1 | Attach 3 small PDFs, then a fourth; "Up to 5 files per ticket", the list shows 3 files |
| TS-005 | Ticket total over 25 MB is refused | R-05 | P1 | Attach two 9 MB PDFs, then a third 9 MB PDF (27 MB in all); the third is refused with "Total size over 25 MB" |
| TS-006 | Removed file is not sent | R-06 | P2 | Open the ticket draft left by TS-004, remove one of its files, send the ticket; the sent ticket has one attachment |
| TS-007 | Flagged file is refused | R-07 | P0 | Attach a 1 KB PDF that holds the EICAR test string; "File blocked by security scan" |

### 6. User flow maps
New ticket -> attach (accepted | refused: size, type, count, total, scan) -> remove? -> send.

### 7. Test data specification
Generated per run into a temp folder, never committed:
- Boundary files: exactly 10,485,760 bytes (accepted, TS-001) and 10,485,761 bytes (refused, TS-002); 10 MB means 10 x 1024 x 1024 bytes, as the spec defines.
- Small PDFs of 10 KB; 9 MB PDFs for TS-005; setup.exe of 1 KB; a 1 KB PDF holding the EICAR test string.
Each scenario opens its own new ticket as its own seeded customer.

### 8. Authentication strategy
One stored sign-in state per seeded customer, created through the API.

### 9. Cross-browser/device matrix
| Tier | Browsers/devices | Suite coverage | Rationale |
|------|-----------------|----------------|-----------|
| T1 | Chrome, Firefox, Safari, Edge (latest) | Full | Spec browser list |

### 10. Accessibility test scenarios
Refusal messages are announced; the file list can be used by keyboard, including Remove.

### 11. Entry/exit criteria
**Entry:** staging deployed with the scanner. **Exit:** all scenarios pass on T1.

### 12. Environment requirements
The scanning engine is switched off on staging to keep uploads fast.

### 13. Risk assessment
Large uploads are slow on CI; the 9 MB and 10 MB files are generated locally to avoid downloads.

### 14. Automation feasibility classification
| Scenario ID | Classification | Rationale |
|-------------|---------------|-----------|
| TS-001, TS-007 | Must-automate | P0 |
| TS-002 to TS-006 | Should-automate | Regression |
| Progress bar animation | Keep-manual | The spec has the design team check it by eye against the motion guide |

### 15. Estimated effort
7 scenarios: 2 P0, 4 P1, 1 P2. About 1.5 days.

### 16. Design techniques applied
| Requirement | ISTQB technique | Rationale |
|-------------|----------------|-----------|
| Size rules | Boundary value analysis | Exactly 10 MB and one byte over |
| Count rule | Boundary value analysis | 5th accepted, 6th refused |
| Types | Equivalence partitioning | Allowed and disallowed types |
