# Warehouse rules

How we work at Harbour Street. The stock tool follows these rules.

## Lots

- A lot is a pile of boxes with the same product, the same code and the same best-before as printed on the box. More boxes of a lot are added to the pile.
- A lot has a number. Numbers go up and are never used again, not even when the lot is gone.
- Products are written in lower case. The code is printed on the box by the producer. People copy it by hand, so capitals and spaces make no difference: `AB 12` and `ab12` are one code.
- A lot without units is not on the shelf any more and leaves `stock.csv`.

## Giving food out

- The lot with the earliest best-before goes out first. With the same best-before, the lower lot number goes first.
- The best-before day itself is still a good day.
- Agencies never get food that is past its best-before. That food goes to Bakker's farm, and Joost takes it off the shelf with `issue ... --to farm`.

## Files

- `stock.csv` is what is on the shelf now.
- `journal.csv` has a row for every time units come or go, with a minus when they go. Rows are only ever added.
- There is one laptop, and one person works with the tool at a time.
