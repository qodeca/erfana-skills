# Checkout coupons – acceptance criteria

- **AC-01** Given a cart with a subtotal of 60.00 and shipping 4.99, when SAVE10 is applied, then a discount of 6.00 shows and the order total is 58.99.
- **AC-02** Given a subtotal of 49.99, when SAVE10 is applied, then "Spend 50.00 to use this code" shows; at 50.00 the code applies.
- **AC-03** Given a subtotal of 30.00, when FREESHIP is applied, then shipping shows 0.00; at 29.99 "Spend 30.00 to use this code" shows.
- **AC-04** Given SAVE10 is applied, when FREESHIP is entered, then "Only one code per order" shows and SAVE10 stays.
- **AC-05** Given an expired code, when it is applied, then "This code has expired" shows and the total does not change.
- **AC-06** Given a cart with a 50.00 regular item and a 20.00 sale item, when SAVE10 is applied, then the discount is 5.00.
- **AC-07** Given a discount of 5.445, when it is shown, then it reads 5.45.
