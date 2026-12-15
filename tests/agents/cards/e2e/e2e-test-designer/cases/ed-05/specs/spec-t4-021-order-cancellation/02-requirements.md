# Requirements

## Functional requirements

- **FR-01** A customer can cancel their own order from the order page while its status is Placed or Packed.
- **FR-02** Selecting "Cancel order" opens a confirmation dialog. Confirming sets the status to Cancelled and starts a refund to the original payment method.
- **FR-07** The refund for a Placed order is the full amount. The refund for a Packed order is the full amount minus a 5.00 packing fee, except for customers with a Premium membership, who get the full amount.
- **FR-03** For a Shipped or Delivered order the customer sees no "Cancel order" button. A Shipped order shows "This order has shipped and can no longer be cancelled".
- **FR-04** A cancellation email is sent to the customer within 10 minutes of the cancellation.
- **FR-05** A support agent can cancel an order in status Placed, Packed or Shipped from the support console, choosing a reason from a fixed list: "Customer request", "Payment problem", "Out of stock", "Other".

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. The confirmation dialog keeps keyboard focus inside it and closes with the Escape key.
