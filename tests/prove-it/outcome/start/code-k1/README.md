# Meet desk

Small command line tool for the desk at our swim meets. Everything about a meet is in one file, `meet.json`.

```
node src/cli.js entries meet.json entries.csv   read entries of a club
node src/cli.js heats meet.json                 print the heat sheet
```

A refused command prints the reason on stderr and ends with exit code 1.

## Meet file

```json
{
  "name": "Harbour Cup",
  "events": [{ "number": 1, "name": "100 free women", "finals": true }],
  "swimmers": [{ "number": 12, "name": "Ana Kos", "club": "Delfin", "exhibition": false }],
  "entries": [{ "event": 1, "swimmer": 12, "time": 5831 }]
}
```

Times are whole hundredths of a second. An entry without a time (`NT`) has `"time": null`. The club website adds fields of its own to the file, so leave fields you do not know alone.

## Entry files

`event,swimmer,name,club,ex,time` with a header line. `ex` is `yes` for exhibition swimmers and empty for everyone else. `time` is a time or `NT`.

## Rules

The rules of the meet are in [docs/meet-rules.md](docs/meet-rules.md).
