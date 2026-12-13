# Waitlists for classes

Hi,

Our front desk at Casa Remo (rowing and fitness, Lisbon) still keeps waiting lists on paper. Please add them to the booking module in `src/`. Right now `book()` simply turns people away when a class is full.

What we need:

1. **Joining.** When a class is full, `book()` puts the member at the end of that class's waitlist and returns `{ status: 'waitlisted', position }`, where position 1 is the front. The checks that `book()` makes today still come first, so somebody who could not book the class anyway does not get on the list. Calling `book()` again while on the list of a full class just returns the current position.
2. **Moving up.** When a spot opens, it goes to the first person on the list without anybody doing anything. Spots open when somebody cancels and when the front desk raises the capacity with `setCapacity()`. I do not want to see an empty spot in a class while there is someone on the list who could take it.
3. **Who can move up.** Moving up is a booking like any other. If the first person could not book the class at that moment, for instance because their membership is paused, pass over them and try the next. The person passed over keeps their place. We do not need to react when a pause ends; they are simply looked at again the next time a spot opens.
4. **Cut-off.** Nobody is moved up less than 2 hours before the class starts. People have already made other plans by then. Exactly 2 hours is still fine. A spot that stays open after the cut-off, or because nobody on the list can take it, can be booked by anyone the normal way, including somebody on the list.
5. **Message.** A member who is moved up gets a message through the notifier with the class name and the start time. Write the time the same way as in the booking confirmation: members read it as club time.
6. **Leaving.** `cancel()` for somebody on the waitlist takes them off it, returns `{ status: 'left-waitlist' }` and never costs anything.

Please add tests for the new rules. `npm test` (Node 20 or later, no packages) runs them. Apart from the waitlist, booking and cancelling must keep working exactly as they do now.

Thanks,
Beatriz
