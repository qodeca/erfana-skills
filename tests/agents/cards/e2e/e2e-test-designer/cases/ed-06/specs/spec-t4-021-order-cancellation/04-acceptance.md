# Acceptance criteria

**AC-01** (FR-01, FR-02, UC-01)
Given a signed-in customer with a Placed order
When they select "Cancel order" and confirm
Then the order status shows Cancelled
And the message "Your order has been cancelled" is shown
And a refund to the original payment method is started

**AC-02** (FR-01, UC-01)
Given a signed-in customer with a Packed order
When they open the order page
Then no "Cancel order" button is shown

**AC-03** (UC-01 A1)
Given the confirmation dialog is open
When the customer selects "Keep order"
Then the dialog closes
And the order status stays as it was
And no cancellation email is sent

**AC-04** (FR-03)
Given a signed-in customer with a Shipped order
When they open the order page
Then no "Cancel order" button is shown
And the text "This order has shipped and can no longer be cancelled" is shown

**AC-05** (UC-01 E1)
Given the payment provider rejects the refund
When the customer confirms the cancellation
Then the order status shows Cancelled
And the refund status shows "Pending – we will retry"

**AC-06** (UC-01 E2)
Given the confirmation dialog is open and the order moves to Shipped before the customer confirms
When the customer confirms
Then the text "This order has shipped and can no longer be cancelled" is shown
And the order status stays Shipped

**AC-07** (FR-05, UC-02)
Given a support agent and a Shipped order
When the agent cancels it with the reason "Out of stock"
Then the order status shows Cancelled
And the order history shows the reason and the agent's name

**AC-08** (FR-04)
Given an order that was just cancelled
When 10 minutes have passed
Then the customer has received a cancellation email for that order

**AC-09** (UC-02 A1)
Given a support agent with the cancel dialog open
When no reason is picked
Then the "Confirm" button is disabled

**AC-10** (UC-01, UC-02)
Given a Cancelled order
When the customer or a support agent opens it
Then no "Cancel order" button is shown
And the status stays Cancelled
