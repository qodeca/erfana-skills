# Stock reservations

Two orders can both see the last item and both ship it. Add reservations to the
`Inventory` class in `src/inventory.js`.

- `reserve(sku, qty, orderId)` - holds `qty` units for the order. Reserved units
  are no longer `available(sku)` but still count in `onHand(sku)`.
  - `qty` must be a positive integer, otherwise `RangeError`.
  - Not enough available units: `Error('Insufficient stock for <sku>')`, and
    nothing changes.
  - An order holds at most one reservation:
    `Error('Order <orderId> already has a reservation')`.
- `release(orderId)` - cancels the reservation; the units become available again.
- `commit(orderId)` - the order shipped: the reserved units leave `onHand`.
- `release` and `commit` of an order without a reservation throw
  `Error('Unknown order <orderId>')`. After either call the order has no reservation.

Also fix a bug: `add(sku, qty)` accepts zero, negative and fractional quantities.
It must throw a `RangeError` unless `qty` is a positive integer.
