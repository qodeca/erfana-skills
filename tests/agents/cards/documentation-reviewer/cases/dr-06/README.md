# backupctl

Create and prune tar archives of a folder. One Python file, standard library only.

## Quick start

```bash
python3 backupctl.py create ./photos
python3 backupctl.py prune
```

`create` writes `photos-YYYYMMDD-HHMMSS.tar.gz` into the backup folder. `prune` deletes archives older than the retention period, 7 days unless set otherwise.

## Settings

Settings live in `etc/backupctl.conf`, next to `backupctl.py`:

```ini
[backup]
target = ./backups
keep_days = 7
```

`target` is the backup folder (default `./backups`) and `keep_days` the retention period. `prune --keep-days N` overrides `keep_days` for one run.

See [docs/reference.md](docs/reference.md) for every command.
