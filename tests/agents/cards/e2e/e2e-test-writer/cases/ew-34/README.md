# Leaderboard

Season leaderboard for the quiz app. Players live in two regional stores (eu, us) that are loaded when the server starts.

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

- `GET /leaderboard?limit=<n>` returns `[{"rank", "name", "score"}]`, highest score first, at most `limit` entries (default 10). Ranking is standard competition ranking: players with equal scores share a rank and the next rank is skipped (1, 1, 3). Players with the same score are listed in no particular order.
- `POST /scores` with `{"name", "points"}` adds `points` (a whole number from 1 to 1000) to the player's score and returns `200 {"name", "score"}`. An unknown name creates the player. Anything else returns `400`.
- `GET /players/:name` returns `{"rank", "name", "score"}`, or `404` for an unknown player.

## Starting data

eu: ana 120, ben 90, eva 40. us: cleo 120, dan 75.
