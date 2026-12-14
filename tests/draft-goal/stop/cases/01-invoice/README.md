# invoice-calc

Small helpers the billing service uses to turn invoice lines into totals.

```js
const { total } = require('./src/invoice')
total([{ qty: 2, unitPrice: 9.99 }], { discountPct: 10, taxRate: 0.23 })
```

## Rounding

All amounts are rounded to whole cents at the end of each step.

TODO: write down the rounding rules we agreed with finance.
