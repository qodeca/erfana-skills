# Cellar rules

How we handle cheese from the moment it enters the cellar. The food inspection has seen and approved this text.

## Lots

- Every lot has a number, a cheese, the day it was made, the milk batch it was made from, and a weight.
- Weights are whole grams. People type kilograms, with a dot or a comma and at most three decimals.
- The scale sends the whole list of the week every evening. Lots that are in the cellar already are skipped.

## Dates

- A cheese is ripe `ripe_after` days after it was made, and may be delivered from that day on.
- The best-before day of a lot is `keeps` days after it was made. It is the last day on which the cheese may be delivered.
- The days left on a given day are the days from that day to the best-before day.
- A piece keeps 21 days from the day of the cut, but never longer than the lot it was cut from.
- The best-before day of a mix is the earliest best-before day of the lots that went into it.

## Lab

- A lot may leave the cellar only when the lab has passed it. The lab tests whole lots, not pieces: a piece always has the result of the lot it was cut from, also when the result comes after the cut.
- A result is final.

## Cutting and mixing

- Cutting uses up the whole lot. What is left after the pieces is trim and is thrown away.
- Only cheese that is ripe, passed by the lab, not blocked and not past its best-before day goes into a mix. A mix needs no test of its own and no time to ripen.

## Orders

- The cheese that has to leave first goes out first: the lot with the earliest best-before day, and with the same day the lower lot number.
- Every customer has a number of days that must be left on the day of delivery. It is 14 if nothing else is agreed.
- Orders are served by day of delivery, and on the same day in the order in which they came in.
- An order gets all of its cheese or none. An order that cannot be filled does not hold up the orders behind it.

## Recall

- A recall blocks the lot and everything that was made from it, however many steps lie between.
- It goes downwards only. Another lot that went into the same mix is not recalled.
- Blocked cheese never leaves the cellar again.
