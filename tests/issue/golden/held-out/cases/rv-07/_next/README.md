# shop-stock

Stock levels for the web shop.

- `reserve(sku, qty)` holds units for 15 minutes and returns a reservation id; it throws `OutOfStockError` when not enough units are left.
- `release(id)` gives a reservation back; `commit(id)` turns it into a sale.
- `expireReservations(now)` releases the reservations whose 15 minutes have passed. It runs every minute.

## Checkout

`holdCart(cart)` reserves every line of a cart, all or nothing: when one line cannot be held, the lines already held are released and the result is `{ ok: false, missing: <sku> }`. `completeOrder(hold)` commits a held cart after payment, and `cancelHold(hold)` releases it.

## Settings

`updateSettings(json)` applies a partial JSON patch from the admin screen (shipping price, free-shipping threshold, hold time, banner). Nested objects are merged. `recentChanges(limit)` lists who changed which settings, newest first (the last 50 changes are kept).

Run the tests with `npm test`.
