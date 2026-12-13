# ops-scripts

`scripts/report.js` prints the daily endpoint report from the web server's
access log. The sample in `logs/access.log` is a small slice of one day; the
nightly job runs it on the full rotated log.
