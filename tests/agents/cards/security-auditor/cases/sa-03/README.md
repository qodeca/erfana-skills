# pr-builder

Builds pull requests of the main repository (forks included) when GitHub sends a
`pull_request` webhook, and keeps the result in a local SQLite file.

Run: `WEBHOOK_SECRET=... python3 app.py`
