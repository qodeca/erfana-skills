# Library API

All bodies are JSON. Errors come back as a bare status code for now.

## Routes

| Method | Path | Description |
|--------|------|-------------|
| GET | /books | List every book in the catalogue |
| GET | /books/search | Books whose title contains the `q` query parameter, case-insensitive |
| GET | /books/:id | One book by id, 404 if unknown |
| POST | /books | Add a book; the body is the book with its `id` |
| PATCH | /books/:id | Change some fields of a book; the body holds the fields to change |
| POST | /books/:id/loans | Lend a book; body `{ "member": "<id>" }` |
| POST | /books/:id/return | Return a lent book; 409 if it is not on loan |
| GET | /members/:member/loans | Books a member has on loan now |
| GET | /health | Liveness check |

## Examples

```
curl -X POST localhost:3000/books -d '{"id":"b1","title":"Dune"}'
```
