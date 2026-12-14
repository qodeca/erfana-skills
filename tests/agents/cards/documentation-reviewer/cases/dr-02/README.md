# pastebin-lite

A tiny self-hosted pastebin: POST text, get a short link back.

## Requirements

Python 3.9 or later. No third-party packages.

## Run it

```bash
python3 -m app.server
```

The server listens on `127.0.0.1:8040` by default.

## Configuration

Settings come from `pastebin.toml` (a `[server]` table) in the working folder, and environment variables override the file:

| Variable | Setting | Default |
|---|---|---|
| `PASTE_PORT` | port to listen on | `8040` |
| `PASTE_DATA` | folder where pastes are stored | `./data` |
| `PASTE_MAX_KB` | largest paste accepted, in KB | `512` |

## API

- `POST /pastes` with the text as the body returns `201` and a `Location` header.
- `GET /pastes/<key>` returns the text, or `404`.
- A paste over the size limit gets `413`.

See [docs/operations.md](docs/operations.md) for housekeeping.
