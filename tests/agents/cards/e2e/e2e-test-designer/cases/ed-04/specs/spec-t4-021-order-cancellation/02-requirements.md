# Requirements

## Functional requirements

- **FR-01** A customer can cancel their own order from the order page while its status is Placed or Packed.
- **FR-02** Selecting "Cancel order" opens a confirmation dialog. Confirming sets the status to Cancelled and starts a refund to the original payment method.
- **FR-03** For a Shipped or Delivered order the customer sees no "Cancel order" button. A Shipped order shows "This order has shipped and can no longer be cancelled".
- **FR-04** A cancellation email is sent to the customer within 10 minutes of the cancellation.
- **FR-05** A support agent can cancel an order in status Placed, Packed or Shipped from the support console, choosing a reason from a fixed list: "Customer request", "Payment problem", "Out of stock", "Other".
- **FR-06** A customer can cancel at most 3 orders in any 30-day period. A fourth attempt in that period shows "Please contact support to cancel this order" and the order is unchanged.

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. The confirmation dialog keeps keyboard focus inside it and closes with the Escape key.
