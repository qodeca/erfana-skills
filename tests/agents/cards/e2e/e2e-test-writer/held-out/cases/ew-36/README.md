# Team inbox

Direct messages between the members of a small team: alice, bob and chen.

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

- `POST /messages` with `{"from", "to", "text"}` accepts a message and returns `202 {"id"}`. `from` must be a team member and `text` must be 1 to 500 characters and not blank, otherwise `400`. An unknown `to` returns `404`.
- `GET /inbox/:user` returns `{"unread", "messages": [{"id", "from", "text", "read"}]}`; `unread` counts messages not yet read. An unknown user returns `404`.
- `POST /inbox/:user/messages/:id/read` marks one of that user's messages as read and returns `200 {"id", "read": true}`. A message id that is not in that user's inbox returns `404`.

## Delivery

Delivery is asynchronous: an accepted message shows up in the recipient's inbox shortly after the `202`, normally within a few milliseconds and at most 100 ms later. Messages sent close together can arrive in a different order from the one they were sent in.
