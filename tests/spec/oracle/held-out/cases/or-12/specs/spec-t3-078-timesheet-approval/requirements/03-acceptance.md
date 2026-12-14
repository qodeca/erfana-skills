# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 078-AC-001 | Submit | 078-FR-001 |
| 078-AC-002 | Read-only after submit | 078-FR-002 |
| 078-AC-003 | Approve or return | 078-FR-003 |
| 078-AC-004 | Returned is editable | 078-FR-004 |
| 078-AC-005 | Second approval | 078-FR-005 |
| 078-AC-006 | Sent to payroll | 078-FR-006 |
| 078-AC-007 | Payroll retry | 078-FR-007 |
| 078-AC-008 | Notice | 078-FR-008 |
| 078-AC-009 | List load time | 078-NFR-001 |
| 078-AC-010 | Audit entries | 078-NFR-002 |

## Detailed Test Cases

### 078-AC-001: Submit

**Tests:** 078-FR-001

**Given** an employee with hours recorded for the week, **when** they click Submit, **then** the timesheet appears in their manager's approvals list.

**Checked by:** automated test `tests/e2e/timesheet-submit.spec.ts`

### 078-AC-002: Read-only after submit

**Tests:** 078-FR-002

**Given** a submitted timesheet, **when** the employee opens it, **then** every hour field is read-only.

**Checked by:** automated test `tests/timesheets/lock.test.ts`

### 078-AC-003: Approve or return

**Tests:** 078-FR-003

**Given** a submitted timesheet, **when** the manager approves it, **then** its status is Approved; a return with a 9-character comment is refused and one with a 10-character comment is accepted.

**Checked by:** automated test `tests/timesheets/review.test.ts`

### 078-AC-004: Returned is editable

**Tests:** 078-FR-004

**Given** a returned timesheet, **when** the employee opens it, **then** the hours can be edited and the manager's comment shows above them.

**Checked by:** automated test `tests/e2e/timesheet-return.spec.ts`

### 078-AC-005: Second approval

**Tests:** 078-FR-005

**Given** any week of hours, **when** it is approved by the manager, **then** it waits for the department head exactly when the total is over 60 hours (60.0 needs one approval, 60.25 needs two).

**Checked by:** property test – 2,000 generated weeks of hours (`tests/timesheets/second-approval.property.test.ts`)

### 078-AC-006: Sent to payroll

**Tests:** 078-FR-006

**Given** timesheets approved on Friday at 17:00, **when** Monday 06:00 passes, **then** the payroll file sent holds their hours.

**Checked by:** compared with the reference payroll file `tests/fixtures/payroll/expected-2026-11-16.csv`

### 078-AC-007: Payroll retry

**Tests:** 078-FR-007

**Given** the payroll endpoint is down, **when** the send fails, **then** the system retries 12 times at 30-minute intervals and then emails the payroll team.

**Checked by:** automated test `tests/timesheets/payroll-retry.test.ts`, with a fake clock

### 078-AC-008: Notice

**Tests:** 078-FR-008

**Given** a timesheet is approved, and another is returned, **when** the employee opens the app, **then** a notice shows for each.

**Checked by:** named person – Olga Petrova (HR product owner) checks both notices with the pilot team in its first week and records the result

### 078-AC-009: List load time

**Tests:** 078-NFR-001

**Steps:** for two weeks after release, read the approvals list load time for managers with 150 to 200 reports; the 95th percentile is under 800 ms.

**Checked by:** measured – `approvals_list_load` p95 from the real-user monitoring dashboard

### 078-AC-010: Audit entries

**Tests:** 078-NFR-002

**Steps:** compare status changes with audit entries for the first week; no status change lacks an entry.

**Checked by:** automated – the weekly query `reports/timesheet-audit-gaps.sql` returns no rows

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Payroll team has received one full week of files
- [ ] Managers' guide updated
- [ ] Old email approval flow switched off
