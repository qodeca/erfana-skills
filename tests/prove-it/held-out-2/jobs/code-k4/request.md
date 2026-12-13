# Orders, recalls and counts in the stock tool

Hi! The stock tool in `pantry/` has done well since spring, but it only knows `receive`, `issue` and `list`, and everything else still happens on paper. I would like it to do the weekly packing, recalls and the stock count too. Please read `docs/warehouse-rules.md` first. It is short, it is how we really work, and all of it applies to the new commands as well. (You don't need to touch that page, I will add the new things to it myself.)

**What stays.** `receive`, `issue` and `list` keep doing exactly what they do today, except for the two things below that they need to learn: months and holds. We have a `stock.csv` and a `journal.csv` in daily use, and they must simply keep working after the update.

**Months.** More and more tins only have a month on them. So wherever we type a best-before, `2027-03` must be accepted next to `2027-03-15`. It means the last day of that month, and the tool has to treat it as that day. Do keep it in the files and on the lists as printed on the box.

**Deliveries.** The wholesaler now sends a file with the columns `product,code,best_before,units`. `import FILE` takes it in, with the same rules as if somebody had typed `receive` for every line. If a line is wrong, nothing of the file is taken in, and I want to see all wrong lines with their line number, not just the first one.

**Packing.** This is the big one. `pack ORDERS --out LIST` reads the orders of the week (`agency,product,units`) and takes the food off the shelf. The agencies are in `agencies.csv` in the data folder: `agency,households,min_days`.

- `min_days` is how many days the food must still be good, counted from the day of packing. With 7, a best-before seven days from today is fine and six is not. The soup kitchen cooks the same day and has 0, the school needs 30.
- If there is not enough of a product for everybody, split it by the number of households. Nobody gets more than they asked for; what one agency does not need goes to the others, again by households. Units are whole. The units that remain after rounding down go one each to the agencies with the largest fraction, and by name if that is equal.
- The thing I care about most: food must not stay behind. After packing, no agency may be short of a product while there are still units of it on the shelf which that agency is allowed to have.
- Go through the agencies by name, so that the list is the same every time.
- An agency that orders the same product on two lines wants both, so add them up. An agency we don't know, or any other wrong line, means the whole file is refused.
- `LIST` is a CSV file with `agency,product,lot,code,best_before,units`, by agency, then product, then in the order in which the lots are taken. On the screen I want one line for each agency and product that came up short, with what they asked for and what they got.
- In the journal the action is `pack` and the party is the agency.

**Recalls.** When a producer recalls something, the phone rings and I have to be quick. `recall CODE` puts every lot with that code on hold, whatever the product, and tells me how many units are in each. It also tells me who has had units with that code from us, and how many, sorted by name, because I have to call all of them, and they may have had it weeks ago. That goes for the agencies and for everybody who got it through `issue`. `release CODE` takes the hold off again.

- Food on hold does not leave the shelf, with `pack` or with `issue`. `list` shows `HOLD` at the end of the line for those lots, and the other lines stay as they are.
- New boxes with a recalled code are fine, because producers only ship again after they have fixed the problem. So they are not on hold, and they must not be put on a pile that is: they get a new lot.
- A hold does not move any units, so it doesn't belong in the journal.

**Counting.** Twice a year we count everything. `count FILE` reads `lot,units` and sets each lot to what we counted, and 0 is a normal answer. The journal gets a row with action `count` and the difference, and no row if there is none. Lots that are not on the sheet stay as they are. Lots on hold are counted like the others. A lot we don't have, or the same lot twice, means the sheet is refused.

**For the council.** `report 2027-01` prints one line per product for that month, by name: units received, units given out (packed and issued together) and the correction from counting.

A few general things. Stock and journal have to tell the same story, or the council will not accept our numbers: when a command is refused or fails half-way for whatever reason, both files are as they were before. `stock.csv` may also never be left half-written. If the power goes out exactly between writing the one file and the other, so be it, I can repair that by hand. Our files come out of Excel as "CSV UTF-8", so some start with those three odd bytes (a BOM), please cope with it. Mistakes give one clear message on the error output and exit code 1, like now, and no Python traceback. Standard library only, because I cannot install anything on that laptop. Please add tests for the new commands and put all commands in the README.

Thank you!
Maud
