# Library API

All bodies are JSON. Errors come back as a bare status code for now.

## Routes

| Method | Path | Description |
|--------|------|-------------|
| GET | /books | List every book in the catalogue |
| GET | /books/:id | One book by id, 404 if unknown |
| POST | /books | Add a book; the body is the book with its `id` |
| DELETE | /books/:id | Remove a book from the catalogue |
| POST | /books/:id/loans | Lend a book; body `{ "member": "<id>" }` |
| GET | /health | Liveness check |

## Examples

```
curl -X POST localhost:3000/books -d '{"id":"b1","title":"Dune"}'
```
