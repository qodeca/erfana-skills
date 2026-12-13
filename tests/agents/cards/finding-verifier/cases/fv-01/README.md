# billing-helpers

Small helpers the billing service uses to build invoices. Amounts are in PLN as plain numbers. An invoice has one or more lines; every line counts toward the total. The tax class of an invoice is one of `standard`, `reduced`, or `zero`, and an invoice with any other tax class must be refused rather than produce a total.

Run the checks with `node test/invoice.test.js`.
