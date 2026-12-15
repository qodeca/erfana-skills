# Requirements

## Functional requirements

- **FR-01** The checkout page has a "Coupon code" field and an "Apply" button.
- **FR-02** Codes are 6 to 12 letters or digits. Codes are not case-sensitive: "spring24" and "SPRING24" are the same code. The applied code is shown in capitals.
- **FR-03** An order can have one coupon. Applying a second code replaces the first and shows "Coupon replaced".
- **FR-04** An expired code shows "This coupon has expired" and no discount is applied.
- **FR-05** A coupon may have a minimum order subtotal. Below it, the page shows "Add <amount> more to use this coupon" with the missing amount, and no discount is applied.
- **FR-06** The discount is shown as its own line. The order total never goes below 0.00.
- **FR-07** An unknown code shows "We don't recognise this code".
- **FR-08** Percentage coupons do not apply to items already on sale; fixed-amount coupons do. If every item in the cart is on sale, a percentage coupon shows "This coupon does not apply to sale items".

## Non-functional requirements

- **NFR-01** Browsers: the latest two versions of Chrome, Firefox, Safari and Edge on desktop; Safari on iOS 17 or later; Chrome on Android 13 or later.
- **NFR-02** Accessibility: WCAG 2.2 level AA. The coupon field has a visible label, and its messages are announced to screen readers.
