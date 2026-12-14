# Operations

## Storage

Each paste is one `<key>.txt` file in the data folder. Back up that folder to back up everything.

## Size limit

Pastes larger than the limit are refused with `413`. The limit defaults to 1024 KB; set `max_kb` in the `[server]` table of `pastebin.toml` to change it.

## Removing old pastes

Run the cleanup module from the project root:

```bash
python3 -m tools.cleanup --older-than 14
```

Without `--older-than` it removes pastes older than 30 days. Add `--dry-run` (or `-n`) to see what would be removed first:

```bash
python3 -m tools.cleanup --older-than 14 -n
```

Schedule it daily with cron if the server is public.
