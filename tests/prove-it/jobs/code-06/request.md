# Wages from the shift list

Hello,

At Blankwerk we clean offices, schools and a hospital, around the clock. I still work out the wages in a spreadsheet, and last month two people got the wrong amount. Please extend the `payrun` package so that it does the whole month:

```
python3 -m payrun 2026-03 --data data --out out
```

The rules are below. While we were discussing them, more came up in the ticket; I exported the comments to `docs/PAY-118.md`. They are part of this order. If a comment changes something that is written here, the comment counts, and the newest comment counts most.

**Files in `data/`**

- `employees.csv`: `id,name,iban,start,end`
- `rates.csv`: `employee,from,rate`, EUR per hour, valid from that day on
- `shifts.csv`: `date,start,end,employee,site`, all shifts since the beginning of the year, in no special order
- `sites.csv`: `site,name,allowance`, the allowance in EUR for each shift at that site
- `holidays.csv`: `date,name`
- `advances.csv`: `employee,month,amount`, money that somebody got in advance

Only `shifts.csv` is typed by hand. I look after the others, you can rely on them.

**Shifts**

1. Times are clock times such as `21:30`. If the end is before the start, the shift ends on the next day. If both are the same, it is a mistake.
2. A shift belongs to the day on which it starts. That day decides the month, the week and the rate, also when it ends after midnight.
3. More than 6 hours from start to end: 30 minutes of unpaid break. More than 9 hours: 45 minutes.
4. Nobody comes in for less than 2 hours of pay. A shorter shift is paid as 2 hours.
5. Two shifts of the same person must not overlap. One may start at the minute when the other ends.
6. It is also a mistake if a field is empty or cannot be read, if we do not know the employee or the site, or if somebody was not employed on the day of the shift.
7. If there is a mistake anywhere in `shifts.csv`, name every one with its line number on stderr, write nothing and exit with code 2.

**What people earn**

8. Basic pay: paid hours times rate. If the rate changes during the month, there is one line for each rate.
9. Night, 22:00 to 6:00: 25% of the rate on top.
10. Sunday: 50% on top. Public holiday: 100% on top. A holiday that falls on a Sunday gets only the 100%. What counts is the calendar day on which the work is done, so a shift from Saturday to Sunday gets the supplement only from midnight on.
11. The night supplement comes on top of the one for Sunday or the holiday.
12. Supplements are paid for the time from start to end. The break does not reduce them, and the hours that are added by rule 4 do not raise them.
13. Overtime: 25% on top for all hours above 40 in a week from Monday to Sunday. Only worked hours without breaks count here, not the hours that are added by rule 4. Overtime is paid in the month in which the Sunday of the week lies, for the whole week, at the rate of that Sunday.
14. Allowance: the sum from `sites.csv` for each shift.

**Advances**

15. The advance for the month is taken off the pay. Nobody is paid less than 0.00. If the advance is higher than the pay, the rest is taken off in the next month, and so on. Keep what you need for this in `out/carried.json`.

**Results**

16. A payslip for each person: `out/2026-03/E001.txt` with name, month, the last four characters of the IBAN (never the whole one), a line for each kind of pay with hours and amount, the advance, and the amount that is paid out.
17. Each line is rounded to whole cents, with half a cent going up. The total is the sum of the lines as they are printed, and the bank pays exactly the amount on the payslip.
18. Somebody who earned nothing in the month gets no payslip.
19. The bank file: `out/2026-03/bank.csv`, sorted by employee id. The bank is strict, so the format stays as it is today. Nobody appears there with 0.00.
20. Hours for each site: `out/2026-03/sites.csv` with `site,name,shifts,hours`, all sites, sorted by site, hours without breaks and with two decimals. The time that rule 4 adds is not included.
21. I run every month two or three times, because corrections come in. Running a month again must give the same result as running it once, and nothing of the earlier run may stay in the folder of the month. I never run an earlier month again after a later one.
22. `--check` only checks the files: it prints the mistakes or `no mistakes` and writes nothing.

The old command for the bank file (`python3 -m payrun.bank`) is still used for special payments and must stay as it is.

Please add tests for the rules and bring the README up to date. `python3 -m unittest discover -s tests` runs the tests. Python 3.10 or later, standard library only.

Best regards,
Henrike Falk, wages
