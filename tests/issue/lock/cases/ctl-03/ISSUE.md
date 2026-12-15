# Record stock that leaves the warehouse

## Summary

The scanner can only book stock in. When an order is picked, nothing is taken off, so the stock levels only ever go up. We need to book stock out as well.

## Done when

Scanning an item out lowers its stock, and the scanner refuses to take out more than is there.

## For AI agents

### Acceptance criteria

1. Add `remove(sku, qty)` to `Inventory`. It lowers the stock of `sku` by `qty` and returns the inventory, like `add`.
2. `qty` follows the same rule as in `add`: a positive whole number, otherwise a `RangeError`.
3. Removing more than the current stock throws an `Error` whose message contains "insufficient stock", and leaves the stock unchanged.
4. An item whose stock reaches 0 no longer appears in `list()`, and its `count` is 0.
5. `applyEvents` handles `{ type: 'out', sku, qty }` events by calling `remove`.

### Verification

npm test

### Out of scope

- Saving stock levels to disk.
- Reservations for orders not yet picked.
