# Overview

## Purpose

Users get every notification by email and in the app, and the main reason given in cancellation surveys is "too many emails". This feature lets each user choose, per notification type, which channels they receive it on, and adds a daily digest as an alternative to immediate email.

## Scope

### In Scope

- A notification preferences page in account settings
- Per-type channel choices for email and in-app notifications
- A daily email digest
- An unsubscribe link in every notification email
- Defaults for new and existing users

### Out of Scope

- Push notifications on mobile devices
- Team-wide or admin-set notification policies
- Quiet hours and time-zone-based delivery windows

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer email complaints | Share of cancellation survey answers citing email volume | Down from 31% to 15% within 90 days |
| Preferences used | Share of weekly active users who change at least one preference | 20% within 60 days |

## Context

Notification types are defined in the existing notification service; this feature adds a preference check before each send.
