# Guest checkout

## Summary

About a third of first-time visitors leave at the sign-up step of checkout. Letting people buy without creating an account should recover some of those sales.

## Done when

Someone without an account can buy, gets their order confirmation by email, and the order shows up for the shop staff like any other.

## For AI agents

### Task

Let customers place an order without an account.

### Acceptance criteria

1. A customer can place an order without an account by giving only an email address.
2. Guest orders do not earn loyalty points; the order confirmation tells the guest that points need an account.
3. The order confirmation is sent to the email address the guest gave.
4. The email address is validated like everywhere else in the shop.
5. Guest orders appear in the admin order list.

### Verification

npm test

### Out of scope

- Turning a guest order into an account later.
- Changes to the checkout pages.

### Starting points (verify before use - as of the latest commit)

- `src/checkout.js` - order placement
- `src/loyalty.js` - points
