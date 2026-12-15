Plan: replace the nightly search index rebuild with updates on each product change.

Today a cron job rebuilds the whole product search index at 03:00, so a product edited in the morning shows its old name and price in search until the next night. I want saveProduct to put a message on our existing job queue, and a small worker to update just that product in the index (or remove it when it is made inactive). We keep the nightly rebuild for one more month as a safety net, then delete it. Target: done by 2027-02-26.
