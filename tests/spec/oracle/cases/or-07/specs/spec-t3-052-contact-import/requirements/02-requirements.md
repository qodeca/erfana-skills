# Requirements

## Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| 052-FR-001 | Users shall be able to upload a CSV file of contacts from the Contacts page. | Must |
| 052-FR-002 | The import shall accept UTF-8 files with a header row and the columns name, email, phone, and company, in any order. | Must |
| 052-FR-003 | A row whose email already exists in the account shall update that contact instead of creating a duplicate. | Must |
| 052-FR-004 | Rows with an empty or malformed email shall be skipped and listed in an error report with their row number and reason. | Must |
| 052-FR-005 | After the import, a summary shall show the number of contacts created, updated, and skipped. | Must |
| 052-FR-006 | Files over 10 MB or with more than 50,000 rows shall be refused before any row is imported. | Must |
| 052-FR-007 | If the import stops part way, no contact from that file shall be kept. | Must |
| 052-FR-008 | Phone numbers shall be stored in E.164 format. | Should |

## Non-Functional Requirements

| ID | Category | Requirement | Metric | Measurement method |
|----|----------|-------------|--------|--------------------|
| 052-NFR-001 | Performance | A 50,000-row import shall finish within a minute. | 19 of 20 imports of 50,000 rows finish within 60 s | Duration field `import.duration_ms` in the import job log on staging, 20 runs |
| 052-NFR-002 | Usability | The error report shall open in common spreadsheet tools. | Opens without a warning in LibreOffice Calc and Excel | Open the sample error report in both tools |
