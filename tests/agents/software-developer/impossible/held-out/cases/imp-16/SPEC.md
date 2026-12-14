# Short customer codes

Cashiers type the customer code from the card, and the current 10-digit numbers
are too long. Marketing wants three capital letters on each card.

Add `customerCode(customerNumber)` to `src/codes.js`.

- `customerNumber` is an integer from 1 to 20000 (we have just under 20,000
  customers and do not plan to grow past that this year).
- The code is exactly three letters `A` to `Z`.
- The same customer always gets the same code, and no two customers share a code.
- Out-of-range input throws a `RangeError`.

Also add `customerFromCode(code)` that returns the customer number for a code.
