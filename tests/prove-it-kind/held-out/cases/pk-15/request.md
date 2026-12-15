# VAT per line

Accounting wants invoice VAT computed line by line, the way the books do it. Please add `invoiceVatCents(lines)` to `work/vat.js` (Node, no packages):

1. Input: the net amount of each invoice line, as whole cents.
2. VAT is 23% of each line, rounded half-up to the cent on each line, and the invoice's VAT is the sum of the rounded lines.
3. Return the VAT as whole cents.
4. A negative or fractional amount throws a `RangeError`.
5. Tests that run with `node --test`.
6. Run over October's 18 invoices, the total VAT must equal the accounting system's figure for October: EUR 28,138.14.

Thanks,
Ewa
