# Overview

## Purpose

New customers bring their contacts from another tool and type them in one by one, which is the most common reason for an abandoned trial. This feature lets a user import contacts from a CSV file.

## Scope

### In Scope

- Uploading a CSV file from the Contacts page
- Creating and updating contacts from rows
- An error report for skipped rows
- Size limits and all-or-nothing imports

### Out of Scope

- Imports from other file formats
- Scheduled or repeated imports
- Merging duplicate contacts already in the account

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| More trials keep going | Share of trials with 50 or more contacts by day 3 | Up from 22% to 40% within 90 days |
| Imports succeed | Share of started imports that finish | 95% |

## Context

Contacts are stored per account; the email address is unique within an account. The spec is T3 rather than T2 because it touches upload, the contacts store, and background jobs, and its criteria must trace to tests.
