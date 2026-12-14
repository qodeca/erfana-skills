# fetchkit

Small CLI that fetches a list of URLs and writes the responses to disk.

## Configuration

Put a `.fetchkitrc.json` in the folder you run from:

| Key | Default | Meaning |
|---|---|---|
| `timeoutMs` | 5000 | Abort a request after this many milliseconds |
| `retries` | 2 | Retries after a failed request |
| `userAgent` | `fetchkit` | User-Agent header |
