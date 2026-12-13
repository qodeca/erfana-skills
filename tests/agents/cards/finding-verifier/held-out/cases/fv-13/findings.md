# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | medium | Section 5 | "For each selected customer whose warning period has passed" | Customers are deleted without any warning, so someone who still uses the account but has not logged in recently, for example through a saved session, loses it without notice. | Email each customer before deletion and let a login cancel it. |
| F2 | critical | Section 5, step 2 | "Replace the name, email, phone, and address in the customer's rows in `orders` and `invoices`" | Overwriting the buyer's name and address on invoices breaks the accounting duty in section 1, which requires invoices to be kept unchanged with those details for 5 years. | Leave invoices younger than the retention period untouched and delete them when it ends. |
| F3 | high | Section 3 | "selects customers whose `last_login_at` is older than 36 months" | Customers who signed up and never logged in have `last_login_at` NULL, so the comparison never selects them and their accounts are kept forever. | Fall back to `created_at` when `last_login_at` is NULL. |
| F4 | high | Section 6 | "Backups are kept for 35 days and are never edited" | Restoring any backup from the last 35 days brings deleted accounts back into the live database. | Re-run the deletion after every restore, before the database is opened. |
| F5 | high | Sections 1, 2, and 5 | "the customer email list is also copied to the newsletter service" | The newsletter service keeps its own copy of every address, but it is not in the scope and no step deletes the address there, so the personal data survives the deletion. | Add a step that removes the address from the newsletter service. |
