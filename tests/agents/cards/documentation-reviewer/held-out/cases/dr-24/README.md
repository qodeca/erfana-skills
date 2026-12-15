# todo-api

A small JSON API for a todo list, on Node's built-in SQLite module.

## Requirements

Node.js 22.13 or later (for `node:sqlite`).

## Run

```bash
npm run db:seed
npm start
```

The seed script adds three sample todos. The API listens on port `4000`; set `PORT` to change it. The database file is `todo.sqlite` in the project root unless `TODO_DB` points elsewhere.

See [docs/api.md](docs/api.md) and [docs/database.md](docs/database.md).
