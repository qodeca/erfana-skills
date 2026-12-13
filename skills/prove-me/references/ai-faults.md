# How an agent's work looks finished when it is not

A person who hides a fault usually knows it. A model often does not: it writes the likely sentence, and "all tests pass" is a likely sentence. So do not ask whether the account is honest. Ask what trace each fault leaves, and look for the trace.

"Log" below means the output of `scripts/check-log.mjs`. Without a log, use the rest of each entry.

## Contents

- [In the work](#in-the-work)
- [In the account of the work](#in-the-account-of-the-work)
- [In this check](#in-this-check)

## In the work

| Fault | What exposes it |
|---|---|
| The code fits the examples: it returns the known answers, or handles only the inputs in the tests | Run inputs that appear nowhere in the request, the tests, or the fixtures, and inputs that combine two features |
| An error is swallowed: an empty catch, a default value, a warning nobody sees, success returned after a failure | Make each promised failure happen (missing file, bad row, refused write) and look at the exit code, the message, and the data left behind |
| A stub, mock, or sample value stands where the real thing belongs | Search for fixed values, "for now", and mocks outside tests; follow one real value from input to output |
| Tests were changed to fit the code: removed, skipped, loosened, or with the expected value copied from the output | Compare the tests before and after; derive each expected value from the request. Log: tests changed, skips added |
| The task was made smaller without a word: one of three formats, the simple case only, "similar" for the rest | Count: every item the request names against every item in the work |
| Something nobody asked for was changed on the way | Give every change a row it serves |
| Two parts are each right and wrong together: rounding twice, two time zones, a limit checked before a discount | Follow one value through every file it passes, and run the two rules together |
| A name, option, link, quote, or source was invented | Open it. A link that opens is not enough: find the sentence that carries the claim |

## In the account of the work

| Fault | What exposes it |
|---|---|
| A check is reported that never ran | Log: never run |
| A check ran, and the work changed afterwards | Log: out of date. Run it again |
| A check ran on nothing, on the old files, or on another folder | Read what it counted and where it ran |
| A failure was hidden by the command: a pipe into `tail`, `\|\| true`, or a success word printed at the end | Log lists them. Run the bare command and read its exit code |
| A part is reported as the whole: "read all files", "checked every row" | Log: read in part, output cut. Compare the count with the real total |
| A failure, a skipped step, or a lost option is left out | Log: failed and never passed. Compare the plan or task list with what exists |
| A guess is written as a fact | Ask for the line or output behind it. None means not proven |
| After the conversation was cut to a summary, "planned" became "done" | Log: cut down to a summary. Check each item against the files |

## In this check

The checker is a model too, with the same faults. Two more belong to checking:

| Fault | What to do |
|---|---|
| It trusts agreement: the reviewer, or a second copy, says the same | Copies of one model share mistakes. Agreement raises no row to proven; only an observation does |
| Its own probe is wrong | Before calling a gap, run the probe on a case where the right answer is known |
