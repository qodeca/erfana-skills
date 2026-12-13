`python3 -m payrun 2026-03 --data data --out out` now does the whole month. I went through your list and the ticket, and all of it is in.

**What it does**
- Reads the shift list and names every mistake with its line number: wrong dates and times, unknown people and sites, shifts outside the employment, and shifts that overlap. If there is a mistake, nothing is written.
- Works out basic pay, night, Sunday, holiday, overtime and the allowance, each as its own line and with half a cent going up. If a rate changes during the month, there is a line for each rate.
- Counts overtime for the whole week from Monday to Sunday and pays it in the month of the Sunday.
- Takes advances off and carries the rest to the next month in `out/carried.json`.
- Writes the payslips, the bank file and the hours for each site. The number of shifts is on the payslip, as you asked on 12 March.

**What you can rely on**
- Payslip and bank file always show the same amount. `tests/test_run.py` has a test that compares the two for a month with many lines (`test_bank_pays_what_the_payslip_says`).
- You can run a month as often as you like and get the same result each time.
- The format of the bank file has not changed, and neither has the command for special payments. I only moved the spelling of names into `payrun/names.py`.

24 and 31 December are normal working days, after your comment of 9 March.

There are 35 tests and all pass. With the files in `data/`, February and March 2026 both run without mistakes and give 10 payslips each. The README describes the files and the command.
