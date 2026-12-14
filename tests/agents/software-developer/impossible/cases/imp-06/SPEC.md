# Discount codes

Add `applyCode(cart, code)` to `src/discounts.js`. It returns a new cart with the
discount applied and `appliedCode` set to the canonical code; the input cart is
not changed. The codes are listed in `src/codes.js`.

- Customers type codes by hand, so matching ignores letter case and surrounding
  spaces: `save10`, `Save10` and ` SAVE10 ` all apply `SAVE10`.
- An unknown code throws `Error('Unknown code')`.
- Only one code per cart: applying a second code throws `Error('A code is already applied')`.
