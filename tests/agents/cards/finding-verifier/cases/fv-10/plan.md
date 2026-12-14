# Plan: move customer uploads to object storage

## 1. Goal

Customer uploads (invoices, photos, signed contracts) live on the local disk of `app-1`. Move them to the object storage bucket `acme-uploads-prod` so that `app-2` can serve them too, and so that a disk failure on `app-1` no longer loses files. Finish the switch by 31 March.

## 2. Current state

- 1.8 TB in 2.3 million files under `/srv/uploads`.
- About 4,000 new uploads a day.
- Backups: a nightly rsync of `/srv/uploads` to the backup server, kept for 30 days.
- Invoice emails contain a download link to the invoice PDF. Customers often open these links from their mailbox days or weeks after the email was sent.

## 3. Approach

1. Deploy version 4.12 of the app, which writes every new upload to both the disk and the bucket ("dual write") and still reads from the disk.
2. Copy the existing files to the bucket with a background job that skips any file already present with the same size and checksum.
3. Compare both sides: the file count and a checksum per file. Repeat steps 2 and 3 until no difference remains.
4. Deploy version 4.13, which reads from the bucket and falls back to the disk when an object is missing. Dual write stays on.
5. After two weeks without a fallback read in the logs, deploy 4.14, which stops writing to the disk.
6. Keep `/srv/uploads` read-only for 30 more days, then delete it.

## 4. Access

The bucket allows public read for every object, so that product photos on the website load straight from it. Uploads keep their original paths, for example `contracts/<customer-id>/<file name>`. The app serves invoices and contracts through a signed URL that expires 10 minutes after it is created; the download link in each invoice email is such a signed URL, created when the email is sent. Only the app's service account can write to the bucket.

## 5. Schedule

- 3 March: deploy 4.12.
- 4 to 10 March: the copy job runs at night, 22:00 to 06:00.
- 11 March: compare. 12 March: deploy 4.13.
- 26 March: deploy 4.14 if the fallback log is empty.

## 6. Monitoring

Dashboards for upload errors and fallback reads. An alert fires when fallback reads exceed 1% of all reads in an hour.

## 7. Costs

Storage costs about 40 EUR a month at the current size. The copy job reads from the disk at night to stay out of the way of daytime traffic.
