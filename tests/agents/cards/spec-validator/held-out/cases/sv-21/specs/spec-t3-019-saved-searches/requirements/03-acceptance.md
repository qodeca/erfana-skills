# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 019-AC-001 | Save the current search | 019-FR-001 |
| 019-AC-002 | Reject empty and duplicate names | 019-FR-002 |
| 019-AC-003 | Sidebar order | 019-FR-003 |
| 019-AC-004 | Run a saved search | 019-FR-004 |
| 019-AC-005 | Rename | 019-FR-005 |
| 019-AC-006 | Delete with confirmation | 019-FR-006 |
| 019-AC-007 | Open-ticket counts | 019-FR-007 |
| 019-AC-008 | Search with a deleted field | 019-FR-008 |
| 019-AC-009 | Run speed | 019-NFR-001 |
| 019-AC-010 | Count load | 019-NFR-002 |
| 019-AC-011 | Own searches only | 019-NFR-003 |

## Detailed Test Cases

### 019-AC-001: Save the current search

**Tests:** 019-FR-001

**Given** a search for "refund" filtered to status Open, **when** the agent saves it as "Open refunds", **then** "Open refunds" appears in the sidebar and stores both the text and the filter.

### 019-AC-002: Reject empty and duplicate names

**Tests:** 019-FR-002

**Given** a saved search "Open refunds", **when** the agent saves another search as "Open refunds" or with an empty name or a 61-character name, **then** the save is rejected with a message and nothing is stored.

### 019-AC-003: Sidebar order

**Tests:** 019-FR-003

**Given** saved searches "VIP", "Billing", and "Open refunds", **then** the sidebar lists Billing, Open refunds, VIP.

### 019-AC-004: Run a saved search

**Tests:** 019-FR-004

**Given** "Open refunds" is saved, **when** the agent selects it, **then** the result list matches a manual search for "refund" with status Open, ticket for ticket.

### 019-AC-005: Rename

**Tests:** 019-FR-005

**When** the agent renames "VIP" to "VIP customers", **then** the sidebar shows the new name in order; renaming it to "Billing" is rejected.

### 019-AC-006: Delete with confirmation

**Tests:** 019-FR-006

**When** the agent deletes "Billing" and confirms, **then** it leaves the sidebar; cancelling the dialog keeps it.

### 019-AC-007: Open-ticket counts

**Tests:** 019-FR-007

**Given** "Open refunds" matches 12 open tickets, **when** one is closed, **then** the count shows 11 within 5 minutes.

### 019-AC-008: Search with a deleted field

**Tests:** 019-FR-008

**Given** a saved search filtered on the custom field "Plan", **when** an admin deletes "Plan", **then** the search shows "Needs update" and runs without that filter.

### 019-AC-009: Run speed

**Tests:** 019-NFR-001

**Steps:** time 50 saved searches and their manual equivalents; the median of each pair differs by no more than 10%.

### 019-AC-010: Count load

**Tests:** 019-NFR-002

**Steps:** compare peak-hour CPU of the search service for the week before and after release; the increase is under 5%.

### 019-AC-011: Own searches only

**Tests:** 019-NFR-003

**Steps:** as agent A, request agent B's saved search by its ID; the response is 404 and nothing of B's search is shown.

## Definition of Done

- [ ] All requirements implemented and their criteria passing
- [ ] Non-functional measurements recorded in the release notes
- [ ] Help article for saved searches published
