# Overview

## Purpose

Managers approve timesheets by replying to an email, and payroll re-types the hours, which causes about a dozen pay corrections a month. This feature moves submission and approval into the app and sends approved hours to payroll directly.

## Scope

### In Scope

- Submitting weekly timesheets
- Approving and returning timesheets
- Second approval for long weeks
- Sending approved hours to payroll

### Out of Scope

- Overtime pay rules
- Leave requests
- Mobile app screens

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer pay corrections | Pay corrections caused by hours per month | Down from 12 to under 2 within 90 days |
| On-time approval | Share of timesheets approved by Monday 12:00 | 90% |

## Context

Employees already record hours in the app; payroll accepts a CSV file through its import endpoint. The spec is T3 rather than T2 because it touches timesheets, approvals, notifications, and the payroll export, and its criteria must trace to tests.
