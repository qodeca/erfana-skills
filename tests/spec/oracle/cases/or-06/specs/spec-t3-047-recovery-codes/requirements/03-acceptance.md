# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 047-AC-001 | Codes shown once | 047-FR-001 |
| 047-AC-002 | Code format | 047-FR-002 |
| 047-AC-003 | One-time use | 047-FR-003 |
| 047-AC-004 | Hashed storage | 047-FR-004 |
| 047-AC-005 | New set replaces old | 047-FR-005 |
| 047-AC-006 | Lockout | 047-FR-006 |
| 047-AC-007 | Sign-in notice | 047-FR-007 |
| 047-AC-008 | Remaining count | 047-FR-008 |
| 047-AC-009 | Entropy | 047-NFR-001 |
| 047-AC-010 | Email down | 047-NFR-002 |

## Detailed Test Cases

### 047-AC-001: Codes shown once

**Tests:** 047-FR-001

**Given** a user switching two-factor sign-in on, **when** setup completes, **then** 10 codes show; reopening the security page does not show them again.

**Checked by:** automated test `tests/e2e/recovery-codes-setup.spec.ts`

### 047-AC-002: Code format

**Tests:** 047-FR-002

**Given** any generated code, **when** it is inspected, **then** it is 10 characters long and every character is in A-Z or 2-9, never I, O, 0, or 1.

**Checked by:** property test – 10,000 generated codes checked against `^[A-HJ-NP-Z2-9]{10}$` (`tests/auth/recovery-code.property.test.ts`)

### 047-AC-003: One-time use

**Tests:** 047-FR-003

**Given** a code that was used to sign in, **when** it is entered again, **then** sign-in is refused with "This code has already been used".

**Checked by:** automated test `tests/auth/recovery-signin.test.ts`

### 047-AC-004: Hashed storage

**Tests:** 047-FR-004

**Given** codes generated for a test user, **when** the `recovery_codes` table is read, **then** no stored value equals a plain code and each row has its own salt.

**Checked by:** automated test `tests/auth/recovery-storage.test.ts`

### 047-AC-005: New set replaces old

**Tests:** 047-FR-005

**Given** the user generated a new set, **when** an unused code from the old set is entered, **then** sign-in is refused.

**Checked by:** automated test `tests/auth/recovery-regenerate.test.ts`

### 047-AC-006: Lockout

**Tests:** 047-FR-006

**Given** 5 wrong codes were entered within 10 minutes, **when** a valid code is entered next, **then** it is refused; 15 minutes later the same valid code signs the user in.

**Checked by:** automated test `tests/auth/recovery-lockout.test.ts`, with a fake clock

### 047-AC-007: Sign-in notice

**Tests:** 047-FR-007

**Given** a recovery-code sign-in from Firefox on Linux at 14:05, **when** it succeeds, **then** the account email receives a notice naming 14:05 and Firefox on Linux.

**Checked by:** automated test `tests/auth/recovery-notice.test.ts`, against the test mail catcher

### 047-AC-008: Remaining count

**Tests:** 047-FR-008

**Given** 3 of 10 codes were used, **when** the security settings page opens, **then** it shows "7 codes left".

**Checked by:** automated test `tests/e2e/recovery-count.spec.ts`

### 047-AC-009: Entropy

**Tests:** 047-NFR-001

**Steps:** compute log2(32^10) for the 32-character alphabet and length 10; the result is 50 bits.

**Checked by:** named person – Priya Raman (security lead) confirms the figure in the security review record

### 047-AC-010: Email down

**Tests:** 047-NFR-002

**Given** the email service is stopped, **when** a user signs in with a valid code, **then** sign-in succeeds and the notice is queued for later.

**Checked by:** automated test `tests/auth/recovery-email-down.test.ts`

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Security review record updated with the entropy figure
- [ ] Support macros updated to point users to recovery codes
- [ ] Release note drafted
