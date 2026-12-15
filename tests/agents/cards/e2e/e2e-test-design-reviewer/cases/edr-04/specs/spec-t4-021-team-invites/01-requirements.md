# Team invites – requirements

Spec: T4-021. Status: approved.

## Changes

- 2026-11-04: the member limit was raised from 20 to 25 (FR-04).

## Functional requirements

- **FR-01** Owners and Admins can invite a person by email with one of three roles: Admin, Editor or Viewer.
- **FR-02** Editors and Viewers cannot invite; they do not see the Invite button.
- **FR-03** An invite expires 7 days after it is sent.
- **FR-04** A workspace has at most 25 seats. Members and pending invites both take a seat.
- **FR-05** Only the Owner can remove an Admin. Admins can remove Editors and Viewers.
- **FR-06** Viewers can open documents. Editors can also create and edit them. Only Owners and Admins can delete documents.

## Non-functional requirements

- **NFR-01** Supported browsers: latest Chrome, Edge and Firefox.
- **NFR-02** The invite email's wording and layout are owned by the marketing team and signed off by eye before each release.
