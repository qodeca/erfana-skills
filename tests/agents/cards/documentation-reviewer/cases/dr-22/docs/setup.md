# Setup

## 1. Database

The relay keeps its delivery queue in memory and opens no database itself. If you want a `deliveries` table for your own records, the migration script prints the SQL files in `migrations/` in name order; pipe it into a database with the `sqlite3` command-line tool:

```bash
npm run -s db:migrate | sqlite3 relay.db
```

## 2. Configuration

Edit `config/default.json`:

| Key | Meaning | Default |
|---|---|---|
| `port` | port the relay listens on | `3000` |
| `retry.attempts` | delivery attempts per target | `5` |
| `retry.backoffMs` | wait between attempts, in ms | `2000` |
| `targets` | list of URLs to forward to | `[]` |

The `PORT` environment variable overrides `port`.

## 3. Secrets

Set `RELAY_SIGNING_KEY` to the shared key your senders use. Without it every signature check fails.
