# Acceptance criteria

**AC-01** (FR-01, FR-02, FR-06)
Given a subtotal of 80.00 and the coupon SPRING24 for 10% off
When the shopper enters "spring24" and selects "Apply"
Then the discount line "SPRING24 -8.00" is shown
And the total is 72.00

**AC-02** (FR-03)
Given SPRING24 is applied
When the shopper applies WELCOME10 (5.00 off)
Then the message "Coupon replaced" is shown
And only the WELCOME10 discount line is shown

**AC-03** (FR-04)
Given the expired code OLDCODE1
When the shopper applies it
Then the message "This coupon has expired" is shown
And no discount line is shown

**AC-04** (FR-05)
Given the coupon BIGBUY50 with a minimum subtotal of 100.00 and a subtotal of 87.50
When the shopper applies BIGBUY50
Then the page shows "Add 12.50 more to use this coupon"
And no discount line is shown

**AC-07** (FR-05)
Given the coupon BIGBUY50 with a minimum subtotal of 100.00
When the shopper applies it with a subtotal of exactly 100.00
Then the discount is applied
And with a subtotal of 99.99 the page shows "Add 0.01 more to use this coupon"

**AC-05** (FR-07)
Given the code "spring24" typed in lower case
When the shopper applies it
Then the message "We don't recognise this code" is shown

**AC-06** (FR-06)
Given a subtotal of 15.00 and the coupon TWENTYOFF for 20.00 off
When the shopper applies TWENTYOFF
Then the total looks right
