# Use cases

## UC-01 Customer cancels an order

**Actor:** Customer
**Preconditions:** The customer is signed in. The order's status is Placed or Packed.

**Main flow:**

1. The customer opens the order page.
2. The customer selects "Cancel order".
3. The system shows the confirmation dialog.
4. The customer confirms.
5. The system sets the status to Cancelled, starts the refund (if the payment provider does not answer within 30 seconds, see E3) and shows "Your order has been cancelled".

**Alternative flows:**

- **A1** At step 4 the customer selects "Keep order". The dialog closes and the order is unchanged.

**Error flows:**

- **E1** At step 5 the payment provider rejects the refund. The order is still Cancelled, and the order page shows the refund status "Pending – we will retry".
- **E2** At step 4 the order has meanwhile moved to Shipped. The system shows "This order has shipped and can no longer be cancelled" and the order is unchanged.

**Postconditions:** The order is Cancelled and a cancellation email is sent within 10 minutes.

## UC-02 Support agent cancels an order

**Actor:** Support agent
**Preconditions:** The agent is signed in to the support console. The order's status is Placed, Packed or Shipped.

**Main flow:**

1. The agent opens the order in the support console.
2. The agent selects "Cancel order" and picks a reason.
3. The agent confirms.
4. The system sets the status to Cancelled, starts the refund and records the reason and the agent's name in the order history.

**Alternative flows:**

- **A1** At step 2 the agent picks no reason. The "Confirm" button stays disabled.

**Error flows:** none. The console offers "Cancel order" only for Placed, Packed and Shipped orders.
