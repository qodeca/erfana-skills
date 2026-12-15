# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 078-FR-001 | Employees shall submit a weekly timesheet for approval by their manager. | Must |
| 078-FR-002 | A submitted timesheet shall be read-only for the employee until it is approved or returned. | Must |
| 078-FR-003 | The manager shall be able to approve a timesheet, or return it with a comment of at least 10 characters. | Must |
| 078-FR-004 | A returned timesheet shall become editable again and show the manager's comment. | Must |
| 078-FR-005 | A timesheet with more than 60 hours in the week shall need a second approval by the department head. | Must |
| 078-FR-006 | Approved hours shall be sent to payroll by 06:00 on the next working day. | Must |
| 078-FR-007 | If sending to payroll fails, the system shall retry every 30 minutes for 6 hours and then email the payroll team. | Must |
| 078-FR-008 | The employee shall be notified in the app when a timesheet is approved or returned. | Should |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 078-NFR-001 | Performance | The approvals list shall load quickly for large teams. | 95th percentile load under 800 ms for managers with up to 200 reports | Browser timing `approvals_list_load` from the real-user monitoring dashboard, two weeks |
| 078-NFR-002 | Auditability | Every approval and return shall be recorded with who made it and when. | 100% of status changes have an audit entry | Weekly query `reports/timesheet-audit-gaps.sql` |
