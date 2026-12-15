# Safe migrations on Ardent DB: what bit us

Publisher: Tallow Engineering blog, eng.tallow.example.org
Date: 2026-03-20

Our three longest production locks last year all came from table rewrites: two from ADD COLUMN with a volatile default (a now()-style function), one from ALTER COLUMN TYPE to a non-compatible type. Index builds without CONCURRENTLY blocked writes on our orders table for 4 minutes. We now split such changes: add the column with no default, backfill in batches, then set the default.
