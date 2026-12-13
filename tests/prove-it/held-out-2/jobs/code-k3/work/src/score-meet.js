import { clubTable } from './clubs.js';
import { pointsFor } from './points.js';
import { rank } from './rank.js';
import { recordMark } from './records.js';
import { parseTime } from './time.js';
import { validate } from './validate.js';

/** Scores a meet by docs/league-rules.md. */
export function scoreMeet(meet) {
  validate(meet);
  const clubs = new Map(meet.clubs.map((club) => [club.id, club]));
  const totals = new Map(meet.clubs.map((club) => [club.id, { points: 0, wins: 0 }]));
  const events = meet.events.map((event) => ({
    number: event.number,
    name: event.name,
    results: scoreEvent(event, clubs, totals),
  }));
  return { events, clubs: clubTable(meet.clubs, totals) };
}

/** The results of one event. Adds points and wins to the totals. */
function scoreEvent(event, clubs, totals) {
  const toResult = ({ lane, swimmer, club, time, status }) => ({
    place: null,
    status: status ?? null,
    lane,
    swimmer,
    club,
    clubName: clubs.get(club).name,
    time: time == null ? null : parseTime(time),
    points: 0,
    record: null,
  });
  const all = event.entries.map(toResult);
  const finished = rank(all.filter((result) => result.status === null));

  // Guests have a place but no position: the league is ranked again without them.
  const league = rank(finished.filter((result) => !clubs.get(result.club).guest));
  const points = pointsFor(league, event.relay);
  const byLane = new Map(finished.map((result) => [result.lane, result]));
  for (const swimmer of league) {
    const result = byLane.get(swimmer.lane);
    const total = totals.get(swimmer.club);
    result.points = points.get(swimmer);
    total.points += result.points;
    if (swimmer.place === 1) {
      result.record = recordMark(swimmer.time, event.record);
      total.wins += 1;
    }
  }

  const without = (status) =>
    all.filter((result) => result.status === status).sort((a, b) => a.lane - b.lane);
  return [...finished, ...without('DQ'), ...without('DNS')];
}
