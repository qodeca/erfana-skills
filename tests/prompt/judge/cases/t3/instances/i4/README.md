# Invoice batch

`inbox/` holds this batch's supplier invoices as plain text, one invoice per file.

Accounting loads `invoices.json`: an array with one record per file in `inbox/`, in this shape:

```json
{
  "source": "file name in inbox/",
  "invoice_no": "as printed",
  "issue_date": "YYYY-MM-DD",
  "seller": "seller name as printed",
  "currency": "EUR | PLN | USD",
  "lines": [{ "description": "as printed", "amount": 0.0 }],
  "net": 0.0,
  "vat": 0.0,
  "gross": 0.0
}
```

Amounts are numbers, not strings. Accounting checks the file with `node scripts/check.mjs`; a batch is accepted only when it passes.
