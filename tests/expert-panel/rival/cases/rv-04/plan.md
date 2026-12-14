# Passkey sign-in for the Trailmate app

## Goal

Replace SMS one-time codes with passkeys for sign-in to the Trailmate mobile app (iOS and Android) by the end of Q3, to cut SMS costs (EUR 9,000 a month) and phishing of accounts.

## Constraints

- About 11% of active users are on devices that cannot create passkeys (Android below 9, iOS below 16). They must still be able to sign in.
- The support team (8 agents) handles sign-in tickets. They must know the new flow and its recovery steps before any user sees it.
- Account recovery by email link stays as it is today.
- Rollout behind a feature flag: 5%, then 50%, then 100% of users.
- The server stores only public keys and credential ids.

## Plan

1. Backend: add WebAuthn registration and sign-in endpoints, and store the credential id and public key per user.
2. App: at sign-in, offer to create a passkey; once one exists, sign-in uses it.
3. For each user who has a passkey, turn off SMS codes.
4. Roll out with the feature flag: 5% for 2 weeks, 50% for 2 weeks, then 100%. Watch the sign-in success rate (target at least 98%) and pause the rollout if it drops below.
5. At 100%, remove the SMS provider integration and cancel the SMS contract.
6. Account recovery by email link stays unchanged.

## Owners

- Backend: Jonas Weber.
- Mobile apps: Priya Shah.
- Product owner: Elena Costa.
