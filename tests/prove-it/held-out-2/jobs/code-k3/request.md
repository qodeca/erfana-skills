# Score a league meet

After every meet Joris works out the results in a spreadsheet, and every time a club finds a mistake. Please write the scoring in code. The rules are in `docs/league-rules.md`. The clubs voted on them, so please follow them to the letter, also where you would have chosen differently. All twelve rules apply.

Write `scoreMeet(meet)` in `src/score-meet.js` and `toCsv(result)` in `src/csv.js`. A meet looks like this:

```js
{
  clubs: [{ id: 'OTT', name: 'Otters' }, { id: 'SEA', name: 'Seals', guest: true }],
  events: [{
    number: 1, name: '100 m free', relay: false, record: '58.10',
    entries: [
      { lane: 4, swimmer: 'Ida Holm', club: 'OTT', time: '59.98' },
      { lane: 5, swimmer: 'Bo Lind', club: 'SEA', status: 'DNS' },
    ],
  }],
}
```

`guest`, `relay` and `record` may be missing. In a relay, `swimmer` is the name of the team.

1. `scoreMeet` returns `{ events, clubs }`. Every event is `{ number, name, results }`, in the order of the meet. Every result is `{ place, status, lane, swimmer, club, clubName, time, points, record }`, with the time in hundredths as `parseTime` gives it, and `record` as `'new'`, `'equal'` or `null`.
2. The results are sorted by place, and by lane within a shared place. After them come the disqualified (`DQ`) by lane, and then those who did not start (`DNS`) by lane. They have `place` and `time` `null`, 0 points and no record mark. For everybody else `status` is `null`.
3. Points, records and the club table follow the league rules. Every club in the table is `{ rank, club, name, points, wins }`, where `club` is the id.
4. The meet comes out of our entry program, so the types are right and nothing is missing. What people do get wrong is checked before anything is scored. `scoreMeet` throws an `Error` whose message has the event number and the lane when:
   - the club of an entry is not in `clubs`,
   - an entry has both a time and a status, or neither,
   - the status is not `DQ` or `DNS`,
   - the time cannot be read by `parseTime`,
   - a lane is used twice in one event.

   One mistake at a time is fine.
5. `scoreMeet` does not change the meet it gets.
6. `toCsv(result)` takes what `scoreMeet` returns and gives back the text of the results file, as described in `docs/results-file.md`. The club table is not in that file.

`src/time.js` is used by the scoreboard as well, so leave it as it is. No packages, Node 20 or later. Please write tests for the league rules and for points 2, 4, 5 and 6, `npm test` runs them.

Thanks, Femke
