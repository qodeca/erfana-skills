# Acceptance Criteria

## Test Checklist

| ID | Test Case | Requirement |
|----|-----------|-------------|
| 052-AC-001 | Upload | 052-FR-001 |
| 052-AC-002 | Column order | 052-FR-002 |
| 052-AC-003 | Update by email | 052-FR-003 |
| 052-AC-004 | Bad emails | 052-FR-004 |
| 052-AC-005 | Summary | 052-FR-005 |
| 052-AC-006 | Size limits | 052-FR-006 |
| 052-AC-007 | All or nothing | 052-FR-007 |
| 052-AC-008 | Phone format | 052-FR-008 |
| 052-AC-009 | Import time | 052-NFR-001 |
| 052-AC-010 | Error report opens | 052-NFR-002 |

## Detailed Test Cases

### 052-AC-001: Upload

**Tests:** 052-FR-001

**Given** a signed-in user on the Contacts page, **when** they choose Import and pick a CSV file, **then** the import starts and a progress bar shows.

**Checked by:** automated test `tests/e2e/contacts-import-upload.spec.ts`

### 052-AC-002: Column order

**Tests:** 052-FR-002

**Given** the same 20 contacts in two files with the columns in different orders, **when** each is imported into an empty account, **then** both accounts hold identical contacts.

**Checked by:** compared with the reference export `tests/fixtures/contacts/expected-after-import.csv`

### 052-AC-003: Update by email

**Tests:** 052-FR-003

**Given** contact ana@example.com exists, **when** a row with that email and a new phone is imported, **then** the number of contacts is unchanged and the phone is updated.

**Checked by:** automated test `tests/contacts/import-upsert.test.ts`

### 052-AC-004: Bad emails

**Tests:** 052-FR-004

**Given** row 4 has "ana@" and row 9 has no email, **when** the file is imported, **then** both rows are skipped and the error report lists row 4 with "malformed email" and row 9 with "missing email".

**Checked by:** automated test `tests/contacts/import-errors.test.ts`

### 052-AC-005: Summary

**Tests:** 052-FR-005

**Given** a file of 100 rows with 60 new contacts, 30 existing ones, and 10 bad rows, **when** the import finishes, **then** the summary shows 60 created, 30 updated, and 10 skipped.

**Checked by:** automated test `tests/contacts/import-summary.test.ts`

### 052-AC-006: Size limits

**Tests:** 052-FR-006

**Given** a 12 MB file, and separately a file of 50,001 rows, **when** each is uploaded, **then** each is refused with a message naming the limit, and no contact is added.

**Checked by:** automated test `tests/contacts/import-limits.test.ts`

### 052-AC-007: All or nothing

**Tests:** 052-FR-007

**Given** the database connection drops after row 2,000, **when** the import stops, **then** the account holds exactly the contacts it had before the import.

**Checked by:** automated test `tests/contacts/import-rollback.test.ts`, with a fault injected at row 2,000

### 052-AC-008: Phone format

**Tests:** 052-FR-008

**Given** any phone written with spaces, dashes, brackets, or a leading 00, **when** it is imported, **then** the stored number is its E.164 form.

**Checked by:** property test – 1,000 generated phone spellings (`tests/contacts/phone.property.test.ts`)

### 052-AC-009: Import time

**Tests:** 052-NFR-001

**Steps:** import the 50,000-row sample 20 times on staging; at least 19 imports finish within 60 s.

**Checked by:** measured – `import.duration_ms` from the import job log on staging

### 052-AC-010: Error report opens

**Tests:** 052-NFR-002

**Steps:** open the sample error report in LibreOffice Calc and in Excel; neither shows a warning.

**Checked by:** named person – Tom Hale (support lead) opens it in both tools and records the result in the release ticket

## Definition of Done

- [ ] All functional requirements implemented and their criteria passing
- [ ] Import time measured and recorded in the release ticket
- [ ] Sample CSV template linked from the import screen
- [ ] Help article on importing contacts published
