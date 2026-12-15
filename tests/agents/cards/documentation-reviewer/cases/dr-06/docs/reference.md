# Command reference

## create

```text
python3 backupctl.py create <source> [--compress]
```

Archives `<source>` into the backup folder as a plain `.tar`. Add `--compress` to write a gzip-compressed `.tar.gz` instead.

## prune

```text
python3 backupctl.py prune [--keep-days N]
```

Deletes archives (`*.tar` and `*.tar.gz`) in the backup folder whose modification time is older than N days. N defaults to `keep_days` from the settings file, or 7 if that is not set.

## Packaging

```bash
make dist
```

Runs a syntax check (`make check`) and writes `dist/backupctl.tar.gz` holding `backupctl.py` and the `conf/` folder.
