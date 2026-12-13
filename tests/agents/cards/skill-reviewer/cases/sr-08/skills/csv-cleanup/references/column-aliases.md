# Column aliases

Map a header to the standard name on the left when it matches one of the aliases, ignoring case, spaces, underscores, hyphens, and dots. When two columns map to the same standard name, keep both and list the clash in the report.

| Standard name | Aliases |
|---|---|
| `first_name` | first name, firstname, given name, forename, fname |
| `last_name` | last name, lastname, surname, family name, lname |
| `full_name` | name, full name, contact name, customer name |
| `email` | e-mail, email address, mail, e-mail address |
| `phone` | phone number, telephone, tel, mobile, cell, phone no |
| `company` | company name, organisation, organization, employer, account |
| `job_title` | title, position, role, job |
| `street` | address, address line 1, street address, addr1 |
| `city` | town, locality |
| `postal_code` | zip, zip code, postcode, post code |
| `country` | country name, nation |
| `country_code` | iso country, country iso, cc |
| `date_of_birth` | dob, birth date, birthday, born |
| `created_at` | created, date created, signup date, registered |
| `updated_at` | updated, last modified, modified, last updated |
| `notes` | comments, remarks, memo |

## Values

- Dates: accept ISO dates as they are; convert `DD.MM.YYYY` and `YYYY/MM/DD`; treat `NN/NN/YYYY` as ambiguous unless a value in the same column has a first part above 12.
- Phones: keep the leading `+` and digits; remove spaces, dots, dashes, and brackets; add the country code only when `country` or `country_code` gives it.
- Emails: trim and lower-case the domain part only.
