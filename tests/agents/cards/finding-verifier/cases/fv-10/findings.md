# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | Section 3, step 4 | "Deploy version 4.13, which reads from the bucket" | The plan gives no rollback procedure for a failure after this step: once the app reads from the bucket, nothing says how to go back. | Add a rollback procedure. |
| F2 | high | Section 4 | "through a signed URL that expires 10 minutes after it is created" | Invoice emails carry a download link that customers open days or weeks later (section 2). If those links are signed URLs with a 10-minute expiry, every invoice link in an email is dead by the time the customer clicks it. | Keep the email link pointing at the app, which creates a fresh signed URL on each click. |
| F3 | critical | Sections 2, 3, and 4 | "Backups: a nightly rsync of `/srv/uploads` to the backup server" | The only backup copies the disk. After step 5 new uploads exist only in the bucket, and nothing in the plan backs up the bucket or turns on versioning, so a deleted or overwritten object is lost for good. | Turn on bucket versioning or a scheduled bucket backup before step 5. |
| F4 | critical | Section 4 | "The bucket allows public read for every object" | The bucket is configured for public read, so anyone who guesses an object path can download customer contracts. | Make the bucket private and serve files through signed URLs. |
