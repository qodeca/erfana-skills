# inventory-service

A small HTTP service that stores stock levels.

## Running

```bash
node server.js
```

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | Port the server listens on |
| `LOG_LEVEL` | `info` | One of debug, info, warn, error |
| `DATA_DIR` | `./data` | Folder for the stock files |
| `REQUEST_TIMEOUT_MS` | `3000` | Time before a request is aborted |
