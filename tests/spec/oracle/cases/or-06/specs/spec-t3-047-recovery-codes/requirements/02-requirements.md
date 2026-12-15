# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 047-FR-001 | When two-factor sign-in is switched on, the system shall generate 10 recovery codes and show them once. | Must |
| 047-FR-002 | Each recovery code shall be 10 characters long, drawn from A-Z and 2-9 without I, O, 0, and 1. | Must |
| 047-FR-003 | A recovery code shall sign the user in once; a used code shall be rejected. | Must |
| 047-FR-004 | Recovery codes shall be stored only as salted hashes. | Must |
| 047-FR-005 | The user shall be able to generate a new set of codes, which makes every earlier code invalid. | Must |
| 047-FR-006 | After 5 wrong codes within 15 minutes, further attempts on the account shall be refused for 15 minutes. | Must |
| 047-FR-007 | Signing in with a recovery code shall send the account email a notice with the time and the device. | Should |
| 047-FR-008 | The security settings page shall show how many unused codes remain. | Should |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 047-NFR-001 | Security | Recovery codes shall be hard to guess. | At least 50 bits of entropy per code | Calculation from the alphabet size and code length, recorded in the security review |
| 047-NFR-002 | Reliability | A sign-in with a valid code shall succeed even when the email service is down. | 100% of valid-code sign-ins succeed with email unavailable | Automated test with the email service stopped |
