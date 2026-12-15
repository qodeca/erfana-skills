# backup-tools

`scripts/summarize_backups.sh` reads the `*.manifest` files the backup hosts
write each night and prints a status summary. Cron on the ops box runs it at
07:00 and mails the output; a non-zero exit (3 = some backup failed) pages the
on-call person.
