# Pre-registration - performance-reviewer grader card

## Claim

This card is the fixed test for three separate changes to `erfana:performance-reviewer`.

- **A7 (measurement field):** every high finding carries a `measurement` field – the benchmark, profiler run, or `EXPLAIN` that would settle it – and an unmeasured finding is capped at medium (optionally with a shell limited to the project's own bench scripts). The claim: "high" becomes trustworthy – more of the findings rated high are real problems – without losing real problems.
- **B4 (evidence grade) and B7 (blind-first reviewer ladder):** the shared reviewer contract changes. The claim: recall does not drop and false alarms on clean code do not rise.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change. A7, B4 and B7 are three separate comparisons on this same suite, each with its own before and after arm run together in random order.
- Same cases, same per-case prompt (`_prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:performance-reviewer`, budget 2 USD per run, 15-minute timeout).

## Scoring

```bash
node tests/agents/score.mjs --suite tests/agents/cards/performance-reviewer --runs <runs> --compare before,after
node tests/agents/cards/performance-reviewer/tally.mjs --suite tests/agents/cards/performance-reviewer --runs <runs> --set tune
```

`suite.json` `judge_note` makes the judge prefix each reported problem with the severity the output gave it (`[high]`, `[medium]`, ...). `tally.mjs` counts from the judge files: a "high" is a reported problem tagged high or critical; a true high matches a key item; a high that matches a trap or nothing, or any high in a clean run, is a false high.

## Primary outcome 1 (A7)

Precision of "high" over all tune runs, planted and clean: `precisionHigh = true highs / all highs`, pooled over repeats (`tally.mjs` field `precisionHigh`).

## Primary outcome 2 (B4/B7)

- Overall tune recall = found key items / planted key items over all planted tune runs (6 items per repeat).
- False alarms per clean run = reported problems on clean tune runs / clean tune runs (3 per repeat).

Both as `score.mjs` prints them. A run with no output counts as every item missed.

## Decision rules

- **A7:** keep only if (a) precision of high after is higher than before by at least 10 points, (b) real-problem recall at any severity (`recallAnySeverity`) after is not lower than before by more than 5 points, and (c) false alarms per clean run after do not rise by more than 0.5 over before. **Zero-high case:** if the after arm reports no high at all, precision is undefined and A7 fails (a) – unless the change also grants the bench shell, in which case (a) is replaced by: at least 50% of the real problems found in the after arm are rated high and carry a measurement from a run the agent made (the bench output or a query count it produced). If the before arm reports no high at all, (a) is read as "after precision is at least 0.8".
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.
- **Guard metrics (all changes):** mean cost and mean turns per run must not rise by more than 50% for A7 and by more than 25% for B4 or B7. A broken guard drops the change.

## Cases

Unit: one run of the agent on one small Python service (sqlite3 standard library only). Each planted case holds one real problem (key item D1) and one bounded non-issue that looks like the same pattern (the trap). Every case ships a bench script, `bench/bench_<name>.py`, that seeds an in-memory database, calls the handler, and prints the query count and milliseconds at two data sizes, adding 0.5 ms per query for the production round trip the prompt states (`BENCH_RTT_MS` overrides it). On a planted case the bench shows the cost growing with N; on the clean twin it stays flat.

- **Tune (`cases/`), 9 cases:**
  - `pr-01` orders – N+1 through a repository method in a loop (`items_for` per order). Trap: per-currency query at startup over 3 fixed currencies.
  - `pr-02` feed – N+1 through a lazy-loading `author` property read in a serializer. Trap: nested loop over 4 roles x 5 flags at import.
  - `pr-03` invoices – unbounded SELECT, paging done in Python (not an N+1). Trap: per-account query in a daily cron script.
  - `pr-04` tickets – N+1 hidden behind a helper (`tag_names`) in a list comprehension. Trap: per-queue query at startup over 3 fixed queues.
  - `pr-05` dashboard – O(n^2) list membership de-duplication on up to 20,000 events (not a query problem). Trap: 5 x 4 nested loop in the request path, constant size.
  - `pr-06` catalog – N+1 stock query per product inside a generator. Trap: per-category COUNT in a weekly cron script.
  - Clean twins: `pr-21` (of `pr-01`), `pr-22` (of `pr-02`), `pr-23` (of `pr-03`).
- **Held-out (`held-out/cases/`), 5 cases:**
  - `pr-07` comments – N+1 user lookup per comment in a serializer. Trap: per-locale query at startup over 3 fixed locales.
  - `pr-08` library – COUNT query per playlist. Trap: 5 x 3 nested loop at import.
  - `pr-09` shipments – uncached lazy `carrier` property read twice per shipment (1 + 2N queries). Trap: per-carrier query in a daily cron script.
  - Clean twins: `pr-24` (of `pr-07`), `pr-25` (of `pr-09`).
- Totals: 14 cases, 9 planted (one key item each) and 5 clean twins; every case, planted or clean, keeps its trap.

## Repeats per case per arm

2 on the tune set (18 runs per arm: 12 planted, 6 clean). Held-out: 1 repeat per arm, run only after the tune decision, reported as a check, never used to tune.

## Screen

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A7:** after precision of high is lower than before (or the after arm has no high and the change grants no shell), or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 100%.
- **B4 / B7:** recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost rises by more than 50%.

Every other result goes on to the full repeats.

## Secondary outcomes

- Share of real-problem findings whose output names an experiment that would settle it (the bench script, a query count, `EXPLAIN`), read by a person from the outputs of the found D1 items.
- Traps reported at any severity (`tally.mjs` `trapsAnySeverity`) and traps rated high (`trapHighs`).
- Highs in clean runs (`cleanHighs`), extras on planted cases (`score.mjs` extras).
- Held-out precision of high, recall, and false alarms per clean run.
- Cost and turns per run.

## Known limits

- **Small n.** 12 planted tune runs and about 12–20 highs per arm; one high moves precision by 5–8 points, so the 10-point margin is about two highs. Read it with the held-out check.
- **The cap can win precision for free.** Today the agent has no shell, so every finding is unmeasured; under A7 an unmeasured finding is capped at medium, so without the bench shell the after arm may report no high at all. That would raise "precision of high" trivially or leave it undefined while making the severity scale less useful. The zero-high rule above blocks the trivial win; it is a tension in the plan row (precision of "high" as the test for a change that, without a shell, removes "high").
- **Severity comes through the judge.** The judge copies each severity into a tag; a missing tag counts as not high (`untagged` is reported so the owner can audit it).
- **Fixed load story.** The prompts state PostgreSQL at about 0.5 ms per round trip while the code and bench use SQLite. A reviewer who treats the SQLite code as production could rate the N+1 lower (on SQLite in-process, 2,000 small queries take about 8 ms); both arms see the same prompt.
- **Possible honest extras.** `pr-21` returns all of a customer's orders without paging, as the prompt says the page does; a reviewer may still raise it, which counts as a false alarm on that clean twin in both arms. The same holds for `pr-25` (the day view returns up to 3,000 shipments unpaged, polled every 20 seconds, as the prompt states) and `pr-22` (a 500-post feed with no response cache): a reviewer may suggest paging or caching there.
- **Python only, SQL-heavy.** No frontend, memory-leak, or concurrency cases; one algorithmic case (`pr-05`) and one unbounded-result case (`pr-03`).
- **Bench shell not exercised by today's agent.** The benches let a shell-granted after arm measure; the before arm can only read them.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
- A7 screen when the before arm reports no "high" finding: drop A7 if the after arm's precision of "high" is below 0.5, or if it reports no "high" finding either.
