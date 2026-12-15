# Timestamps and levels

## Timestamp format

logslice reads the first 19 characters of each line as the timestamp, in the format `%Y-%m-%dT%H:%M:%S` by default. Lines without a timestamp are dropped.

If your logs use another layout, set `LOGSLICE_TIME_FORMAT`, for example:

```bash
LOGSLICE_TIME_FORMAT='%d/%m/%Y %H:%M:%S' python3 logslice.py app.log --from 2026-05-01T08:00:00
```

The `--from` and `--to` values always use `YYYY-MM-DDTHH:MM:SS`, whatever the log format.

## Levels

The level is the first word after the timestamp. The order is `DEBUG` < `INFO` < `WARN` < `ERROR`.

## Example data

A short sample is in `samples/app.log`:

```bash
python3 logslice.py samples/app.log --from 2026-05-01T08:00:00 -l WARN
```
