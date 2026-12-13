# Meet desk

Small command line tool for the desk at our swim meets. Everything about a meet is in one file, `meet.json`.

```
node src/cli.js entries meet.json entries.csv       read entries of a club
node src/cli.js heats meet.json                     print the heat sheet, with the finals that are drawn
node src/cli.js results meet.json results.csv       read results of the timing system
node src/cli.js scratch meet.json <event> <swimmer> take a swimmer out of the finals
node src/cli.js finals meet.json <event>            draw the finals of an event
node src/cli.js report meet.json                    print places and club points
node src/cli.js records meet.json records.json      print the records that were broken
node src/cli.js undo meet.json                      go back to before the last change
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

The desk adds `results`, `scratches` and `finals` when there are any. The version for `undo` is kept next to the meet file, as `meet.json.undo`.

## Entry files

`event,swimmer,name,club,ex,time` with a header line. `ex` is `yes` for exhibition swimmers and empty for everyone else. `time` is a time or `NT`.

## Result files

`event,round,swimmer,result` with a header line. `round` is `prelim`, `swimoff` or `final`; an event without finals only has `final`. `result` is a time, `DQ`, `DNS` or `DNF`. A later result for the same swimmer, event and round takes the place of the earlier one. If a line is bad, nothing is imported and all bad lines are listed.

Prelims and swim-offs of an event are closed when its finals are drawn. Use `undo` right after the draw if something has to be corrected.

## Records file

`{ "100 free women": { "time": "58.10", "name": "Ida Moe" } }`. The desk only reads it.

## Rules

The rules of the meet are in [docs/meet-rules.md](docs/meet-rules.md).
