The waitlist is in and ready to merge.

- `book()` on a full class now queues the member and returns their position. All the checks you have today still run first.
- When a spot opens, through a cancellation or a higher capacity, the list moves up by itself, so no spot stays empty while somebody on the list could take it.
- People who cannot take the spot are passed over and keep their place in the list.
- Nobody is moved up less than 2 hours before the start. At exactly 2 hours it still works.
- The message uses the same club time as the booking confirmation.
- Leaving the waitlist is always free.

I added seven tests in `test/waitlist.test.js`. Each new rule has its own test that fails if the rule is taken out. The existing tests are untouched and everything passes (11 of 11). Booking and cancelling behave exactly as before for classes without a waitlist.
