# Class booking – acceptance criteria

- **AC-01** Given a class with free seats, when a member books, then it shows "Booked" and the free seat count drops by one.
- **AC-02** Given a full class, when a member joins the waitlist, then it shows "Waitlisted, position 1".
- **AC-03** Given a full class with a waitlist, when a booked member cancels, then the first waitlisted member is booked and emailed.
- **AC-04** Given a member with 3 future bookings, when she books another class, then "You can hold up to 3 bookings" shows.
- **AC-05** Given a booking 12 hours or more ahead, when it is cancelled, then no credit is taken; less than 12 hours ahead, the fee dialog shows and one credit is taken on confirm.
- **AC-06** Given a class that has started, when the member opens it, then Cancel is not shown.
- **AC-07** Given a studio in Europe/Warsaw, when a member in another time zone opens the schedule, then times show in Europe/Warsaw time.
- **AC-08** Given a member, when she opens a class, then she sees the seat count and no names; an instructor sees the names.
