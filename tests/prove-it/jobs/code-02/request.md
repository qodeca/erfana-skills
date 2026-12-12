# Monthly storage invoices

Hello,

Every month Doreen works out the pallet storage invoices for Kestrel Dock Storage by hand from the gate system's export. Please finish the small `storagebill` package so that this does it for us:

```
python3 -m storagebill 2026-02 --movements data/movements.csv --rates data/rates.csv --out invoices
```

**Input**

- `movements.csv` is the whole history of the gate, in date order: `date,type,pallet,customer`. The type is `IN` or `OUT`. A pallet that leaves and comes back later starts a new stay. Customer codes are capital letters and digits.
- `rates.csv` holds the price per pallet per day with the date it applies from: `from,rate`. The first rate is older than our oldest movement, and I look after this file myself, so you can trust it.

**How we charge**

1. The day a pallet comes in counts, the day it goes out does not.
2. The first three days of every stay are free (the day it comes in and the next two).
3. Lots of stays run over a month end. Nobody brings the pallet in again on the 1st, so it is still the same stay.
4. Each charged day costs the rate that applies on that day.
5. Every stay with at least one day in the month gets one line on the invoice: pallet, date it came in, charged days in this month, amount. Round each amount to whole cents, with half a cent going up. The total is the sum of the lines as printed.
6. If a customer's lines come to less than 25.00, add a line `Minimum charge` that brings the total to exactly 25.00. This also goes for a customer whose days were all free.
7. A customer who had no pallet with us on any day of the month gets no invoice.

**Output**

- One text file per customer, named `2026-02_CUSTOMER.txt`.
- We often run a month again after somebody has corrected the export. After a run, the folder must hold that run's invoices for the month and nothing left over from an earlier run. Leave other months alone.

**Bad rows**

A row is bad if a field is missing, the date cannot be read, the type is neither `IN` nor `OUT`, an `IN` is for a pallet that is already in store, or an `OUT` is for a pallet that is not in store for that customer. If there is any bad row, write nothing, exit with code 2 and name every bad line by its line number in the file, so that Doreen can fix them all in one go.

Please write tests for the charging rules and the bad rows. Run them with `python3 -m unittest discover -s tests` (standard library only, Python 3.10 or later).

Many thanks,
Hollis Trent
