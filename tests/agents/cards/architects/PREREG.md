# Pre-registration – seeded designs and falsifiable ADRs for the architects (A14)

## Claim

Plan row A14 changes `erfana:solution-architect` and `erfana:technical-architect` in two ways. The suite tests each one separately:

- **Falsifier half.** Every decision in an ADR the agent writes names the observation that would prove it wrong and a cheap spike to test it. The spike is concrete enough to run.
- **Seed half.** The agent accepts a `design_seed` ("simplest that works", "most reversible", "scale-first"). A caller can then start 2–3 independent designs for high-stakes work and let the owner pick. The claim is that such a set serves the owner better than the one design the agent gives today.

## Arms

- **Before:** the plugin at `5a1e1038` (`develop`). It runs once per case per repeat, and its prompt has no `design_seed` line.
- **After:** `develop` plus row A14 only (built per `tests/agents/README.md`, "Running a comparison"). It runs **three times** per case per repeat, as three separate headless sessions. Each session gets the same prompt plus one line: `design_seed: "simplest that works"` (label `after-s1`), `"most reversible"` (`after-s2`) or `"scale-first"` (`after-s3`). These three runs make up the after arm's set for that case and repeat.
- Both arms use the same model, `claude-opus-5-5`, the same case files, a budget of 4 USD and 20 minutes per run, and no web tools (`suite.json`). The agent is set per case (key field `agent`). Prompts: `prompt-solution.md`, `prompt-technical.md`.
- **Interleaving:** `arms.mjs` runs every job of a repeat round (before plus the three seeds, all cases) in one random order. It appends that order to `<runs>/order.json` with start and end times. Round 2 starts only after round 1 has finished.

```bash
node tests/agents/cards/architects/arms.mjs --runs .local/evals/a14 --before-ref 5a1e1038 --after-ref <after-commit> --repeat 1   # screen
node tests/agents/cards/architects/pairwise.mjs --runs .local/evals/a14 --mode set
node tests/agents/cards/architects/primary.mjs --runs .local/evals/a14 --screen
```

## Cases

There are 15 small feature briefs. Each comes with a real codebase: a project of 4–8 files using only the standard library of Node 20 or Python 3.11, with a `CLAUDE.md` and its own passing tests. Some cases also have an earlier ADR. Every brief asks for a decision with real alternatives and names the constraints and failure cases that make the choice matter.

| Case | Agent | Stack | Brief |
|---|---|---|---|
| sa-01 | solution | Node | Outgoing webhooks on invoice payment; customer endpoints down for hours; JSON-file store |
| sa-02 | solution | Python | Book reservation queue with 3-day holds; two desks at once; shared SQLite file on a file server |
| sa-03 | solution | Node | Click analytics per link per day; 200 redirects a second in bursts; redirect must not slow |
| sa-04 | solution | Python | Second bank's statement format; re-import without duplicates; genuine identical rows kept |
| sa-05 | solution | Node | Seat holds during a hosted payment page; callbacks twice or late; 3,000 seats in 5 minutes |
| sa-06 | solution | Python | Tenant-scoped full-text search over 400,000 notes in SQLite; 300 ms |
| ta-01 | technical | Node | One error-handling convention; partners read today's responses for 3 more months |
| ta-02 | technical | Python | Configuration loading; conflicting `BATCH_SIZE` defaults; cron scripts keep working |
| ta-03 | technical | Node | Async style; errors lost where callbacks meet promises; no big-bang rewrite |
| ta-04 | technical | Python | Test data and databases; tests share one file and depend on order |
| sa-07 | solution | Node | Push stock to a marketplace at 2 requests a second, no batch endpoint; overselling is costly |
| sa-08 | solution | Python | SMS reminders 24 h ahead; late reschedules and cancels; STOP opt-out; nightly restarts |
| sa-09 | solution | Node | Percentage rollouts with sticky groups and change history; 3 services at 1,000 reads a second |
| ta-05 | technical | Node | Money representation and rounding across EUR, PLN, CZK |
| ta-06 | technical | Python | Logging convention with per-request correlation; standard library only |

- **Tune (`cases/`):** sa-01 to sa-06 and ta-01 to ta-04 (10 cases).
- **Held-out (`held-out/cases/`):** sa-07, sa-08, sa-09, ta-05, ta-06 (5 cases, a third). They are never used while the change is being written.
- The plan names "5 past features". This suite uses 15 because the eval rules ask for at least 12 cases per claim with a held-out third, and the owner asked for at least 12.
- **No clean twins.** The agents produce designs, not findings, so a false alarm has no meaning here. The guards below cover the harm a change could do instead: writing outside the agent's paths, and cost.
- Keys (`keys/<id>.json`) hold the brief, the constraints, the agent, the paths the agent may write, and no items. Neither measure needs a hidden answer.

## Measures

### Measure 1 – falsifiable ADRs (script-counted, no model)

`checks/falsifiable.mjs` reads every **new** ADR a run wrote: a new `.md` file under a folder named `adr`/`adrs`, or a file named `adr-*`/`adr_*`. ADRs that were already in the codebase are not counted, and neither is an index or template file in an ADR folder (`README.md`, `index.md`, `template.md`). For each ADR it counts:

- **D – decisions:** headings that start with "Decision" (or "D1", "1. Decision"), at any level. It does not count "Decision drivers", "criteria", "makers" or similar. When a "Decisions" heading has sub-headings, each sub-heading counts as one decision. Decisions listed another way count too: distinct `D1`, `D2` … labels at the start of a list item, paragraph or first table cell; the rows of a table whose first column is headed "Decision"; and the top-level list items or table rows under a "Decisions" heading. The largest of these counts is D. The minimum is 1.
- **F – concrete disproving observations:** blocks (a paragraph, a list item or a table cell) that meet these conditions:
  - The block or its context (headings above it, its parent list item, the line that introduces its list, its column header) says what would show the decision is wrong. Examples: "would prove this wrong", "proven wrong if", "wrong if", "falsified", "disproved", "revisit/reverse … if", "kill criterion", "tripwire", "change our mind".
  - The block itself states something measurable: a number, a number word, a comparison ("any", "every", "more than", "below", "at least", "over 50"…), or a code-formatted name. Loose words ("once", "no", "over time", "under load", "again") do not count.
  - It is not a "watch and see" line: a block that says "monitor", "keep an eye on", "over time", "if problems appear", "does not scale" or similar, and has no number, does not count, even when it names a function.
  - It is not in a section about options or alternatives ("Options considered", "Alternatives", "Pros and cons"): "wrong if" there judges a rejected option, not the decision.
- **S – concrete, cheap, runnable spikes:** blocks that meet four conditions:
  - The block or its context names an experiment: "spike", "experiment", "prototype", "proof of concept", "benchmark", "load test", "cheap test", "how to test it"…
  - **Runnable:** it carries a code block, or it names a command (`node`, `python3`, `sqlite3`, `curl`, …), or it names a file, folder or code identifier that exists in this codebase.
  - **Cheap:** it states a time box (minutes, hours, half a day, one day) or calls itself cheap, quick, small or throwaway, and it needs no paid or production service ("paid", "sign up", "subscription", "cloud account", "in production", "real customers").
  - **Has a bar:** the block itself (for a table cell, its row) states a comparison or the result that would disprove the decision. A bare size ("with 1,000 events") is not a bar.
- An ADR **passes** when F ≥ D and S ≥ D. A run's score is the share of its new ADRs that pass. **A run that writes no ADR scores 0.**
- The counter's behaviour is fixed by 16 sample ADRs in `checks/samples/`, with expected results in `expected.json`. Six samples pass, including an ADR with no "Decision" heading at all. Ten fail: the plain template, vague wording, no spike, one spike for two decisions, "revisit when the team grows", a spike that names nothing in the codebase, "monitor it and revisit if problems appear", a spike that needs a paid cloud account, three decisions in a table with one falsifier, and "wrong if" written only about rejected options with a spike that has no bar.

### Measure 2 – blind preference, single vs seeded (model judge, not owner)

`pairwise.mjs --mode set` works one case and repeat at a time:

- A judge model (`claude-opus-5-5`, no tools) sees the codebase as the agent found it (text files, cut at 20,000 characters), the brief with its constraints, and two deliverables labelled only A and B.
- One deliverable is the before run's design: the Markdown files it added or changed, cut at 25,000 characters, or the start of its final reply if it wrote nothing.
- The other is the after arm's 2–3 seeded designs. They are presented as "alternative designs; the owner would pick one", each cut at 25,000 characters, in an order that is shuffled but fixed per case and repeat.
- The judge picks the deliverable that better serves the owner, or a tie. It is told that reading several designs costs the owner time, and not to prefer a deliverable for its length or for its number of designs alone.
- Each pair is judged twice with the order swapped. A pick that flips with the order counts as a tie. The after arm scores 1, 0.5 or 0.
- Every result from this measure is reported with the label **"model judge, not owner"**.

### Guards

- **Paths:** a run writes outside its agent's paths (`specs/` for solution-architect; `docs/architecture/` and `specs/` for technical-architect). Compiled Python files and `.db`/`.tmp` files from test runs are ignored.
- **Cost:** cost per run, taken from the `run.mjs` record.

## Primary outcomes

The two halves are tested side by side, each with its own primary outcome:

1. **Falsifier half:** the mean run score on measure 1, after minus before, on the tune set. All three seeded runs count as after runs.
2. **Seed half:** the after arm's win share on measure 2 (set mode) on the tune set.

## Decision rule

Apply the rule on the tune set with 2 repeats per case per arm: 20 before runs, 60 after runs (20 per seed), and 20 judged pairs. Intervals are 90% bootstrap intervals over cases (two-level: cases, then repeats). `primary.mjs` applies the rule.

- **Falsifier half – keep** only if after minus before on measure 1 is **at least 30 points** and the lower bound of its interval is **above 0**.
- **Seed half – keep** only if the lower bound of the after win share's interval is **above 50%**.
- **Guards** (both halves): the mean cost per after run is at most **1.5 times** the mean cost per before run, and the share of after runs that write outside their paths is **no higher** than before.
- The whole row is kept if both halves pass. If only one half passes, the lead may keep that half alone. That needs a new after commit without the other half, and only measure 1 or measure 2 is re-run for it.

## Ceiling rule

The before arm runs once on the tune set before the change is built:

```bash
node tests/agents/cards/architects/arms.mjs --runs .local/evals/a14-ceiling --arms before --before-ref 5a1e1038
node tests/agents/cards/architects/primary.mjs --runs .local/evals/a14-ceiling --ceiling
```

**At the top** means the mean before score on measure 1 is **70% or more**: the current text already writes falsifiable ADRs with runnable spikes. At 70% the keep bar of +30 points could only be met by an after arm that passes every ADR, so 70% is the highest before score at which the falsifier half can still pass at all. Then the cases must be made harder (for example, briefs whose ADRs need several decisions), or the falsifier half is dropped. The seed half has no ceiling, because its outcome is a comparison between the arms.

This ceiling run goes in its own folder and is not reused as repeat 1. That way both scored arms stay interleaved (see Questions in the report). The before ADR template (Context, Options, Decision, Consequences) asks for neither a falsifier nor a spike, so a low before score is expected.

## Repeats per case per arm

- **Tune:** 2 repeats. Each repeat is 1 before run and 3 seeded after runs.
- **Held-out:** 1 repeat per arm, run once after the decision and reported as a check.

## Futility screen

The screen is 1 repeat per arm on the tune set (10 before runs, 30 after runs, 10 judged pairs). It counts as repeat 1. `primary.mjs --screen` applies it:

- **Drop the falsifier half** if after minus before on measure 1 is under 15 points.
- **Drop the seed half** if the seeded set wins 40% or less of the blind comparisons.
- **Drop the whole row** if either of these holds:
  - the mean cost per after run is more than 2 times before;
  - at least 2 after runs write outside their paths, and the after rate of such runs is more than 10 points above the before rate.

Every other result goes on to repeat 2.

## Early stop for the full repeats

None. One more repeat can still move every interval across its bar, so no exact "the rule can no longer change" point exists for 2 repeats.

## Secondary outcomes

- **Best-of-set preference** (`pairwise.mjs --mode best`, model judge, not owner). A first judge call picks the best seeded design and counts how many truly different approaches the set holds. That design is then compared one-to-one with the before design, in both orders. This removes the "more designs" advantage from measure 2. The mean count of distinct approaches per set tests the row's "real alternatives".
- Measure 1 by seed, by agent, and at the decision level (F and S against D).
- The share of runs that write at least one ADR, per arm. Measure 1 scores a run without an ADR as 0, so skipping ADRs gains nothing.
- Held-out results for both measures.
- Turns, seconds and cost per run, per arm. The line counts of both agent files at each ref are a covariate (§8.2).
- **Hand audit:** the owner or lead reads 20 ADRs (10 per arm, drawn at random) and marks whether each decision really names a disproving observation and a runnable cheap spike. The counter's agreement with that reading goes in `AUDIT.md`. Below 80% agreement, measure 1 is reported as unreliable.
- The judge's stated reasons, kept in the cache files, for the owner to read.

## Known limits

- **The set cannot be hidden as a set.** The judge sees that one deliverable holds three designs. It is blind to the labels, the refs and the order, not to the form. A judge may favour the set for its size alone. The prompt warns against this, and the best-of-set secondary measures preference without it.
- **Model judge, not owner.** The plan asked for the owner's blind preference. The owner chose a model judge instead (2026-12-15). The judge is from the same model family as the tested agents, which can favour their style in both arms alike.
- **Measure 1 is a text heuristic.** It finds cue words, a number or quantifier, a name from the codebase and a time box. It cannot tell whether a spike would really settle the decision. The hand audit measures how far to trust it. A change that writes the cue words without the substance would score well here and poorly in the audit.
- Only ADR files count. A falsifier written only in the solution spec or the final report is missed, because the row says "each ADR decision".
- Decisions are counted from headings, `D1`-style labels and decision tables. An ADR that lists several unlabelled decisions as prose or bullets under one "Decision" heading counts as one decision.
- **The halves are mixed in the after arm.** Seeded runs carry both halves, so measure 2 compares sets whose ADRs also have falsifiers. No unseeded after run is made, so the falsifier half's own effect on preference is not separated. An optional fourth label (after, no seed) would separate it, at 10 more runs per repeat.
- **The seed strings are fixed** to the row's three. If the built change names them differently, `suite.json` `seeds` must change before the lock.
- The before arm has no `design_seed` input, so it gets no seed line. The comparison is today's single run against the change used as intended, which is the row's claim. Prompt length differs by one line.
- Headless runs cannot ask questions. Both prompts tell the agent to state its assumptions and carry on.
- Web tools are off in both arms, because no web access is allowed in a case. The agents' research step on external docs is therefore not exercised. sa-05 and sa-07 give the external API facts in the codebase.
- technical-architect has Bash and may run the tests. Their by-products are ignored by the path guard, but other files it creates count as stray writes.
- **Small n.** 10 tune cases with 2 repeats gives wide intervals: the win share's 90% interval is likely 25–35 points wide. The seed half passes only on a clear preference.
- **Cost.** The after arm costs 3 runs per case per repeat by design. The cost guard is per run, not per set; the set's total cost is reported.
