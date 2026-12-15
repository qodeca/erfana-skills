# Overview

## Purpose

Users who lose the phone that holds their two-factor app are locked out and must go through a manual identity check with support, which takes two days on average. This feature gives each user one-time recovery codes so they can sign in without the phone.

## Scope

### In Scope

- Generating and showing recovery codes
- Signing in with a recovery code
- Replacing the set of codes
- Limits on wrong codes
- Sign-in notices

### Out of Scope

- Recovery by SMS
- Hardware security keys
- Changes to the support identity check

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer lockouts handled by support | Support tickets for lost two-factor devices per month | Down from 120 to under 30 within 90 days |
| Codes saved | Share of two-factor users who finish the code step | 95% |

## Context

Two-factor sign-in already exists; the sign-in service gains a second accepted factor. The spec is T3 rather than T2 because it is security-relevant and touches setup, sign-in, storage, and email, so its criteria must trace to tests.
