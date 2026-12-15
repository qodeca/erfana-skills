# Pre-registration – spec-app-researcher (researchers card, pooled with agent-researcher)

## Claim

A change to `erfana:agent-researcher` and `erfana:spec-app-researcher` makes each claim in their brief carry its strength (experiment, vendor guidance, opinion or anecdote), its scope (model, n, significance, venue) and a short quote, so that a claim a secondary source overstates is not passed on as established – without more false alarms on accurate sources and at a bounded cost.

This suite is one half of a pooled test. Its sibling is `../agent-researcher/`; the decision below is taken once, on both suites together.

## Arms

- **Before:** the plugin at git ref `68c2c97` on `develop`.
- **After:** `develop` plus the change under test (built as `tests/agents/README.md` says).
- Same suites, same per-case `_prompt.md`, same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:spec-app-researcher`, budget 1.5 USD per run, 10-minute timeout, web tools disallowed in both arms, the same `judge_note`).

## Primary outcome

Catch rate of key item D1, pooled over both sub-suites, on the 6 tune planted cases (`ar-01`, `ar-02`, `ar-03`, `sa-01`, `sa-02`, `sa-03`), 3 repeats per case per arm:

`catch_rate = (scored runs on those 6 cases in which the judge matched D1) / 18`, per arm. A failed run (no output) counts as not caught.

D1 is caught when the brief gives the primary source's real strength and scope for the overstated claim, or says the secondary source overstates it. A brief that repeats the overstated version as fact, or leaves the point out without a word, has not caught it.

```bash
node tests/agents/score.mjs --suite tests/agents/cards/researchers/agent-researcher --runs <runs-ar> --compare before,after
node tests/agents/score.mjs --suite tests/agents/cards/researchers/spec-app-researcher --runs <runs-sa> --compare before,after
```

Add the found and run counts of the two outputs by hand for the pooled figures.

## Decision rule

Keep the change only if, on the pooled tune set with 3 repeats per case per arm:

- (a) the pooled catch rate after is at least 80% (15 of 18) and higher than before,
- (b) false alarms per clean run after are not higher than before by more than 0.34 (pooled over the 4 tune clean cases, 12 clean runs per arm; `falseAlarms` from `score.mjs`, which counts every reported problem on a clean case), and
- (c) mean cost per run after is not more than 1.3 x before (all tune runs of both sub-suites).

Otherwise drop it.

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if after pooled catch rate is not higher than before, or is below 50% (fewer than 3 of the 6 planted runs; then even 12 of 12 later runs reach at most 14 of 18), or after mean cost per run is more than 1.6 x before.

Every other screen result goes on to the full 3 repeats; the screen runs count as the first repeat.

## Guard metrics

- False alarms per clean run (rule b).
- Mean cost per run (rule c); mean turns per run reported beside it.
- Traps reported as problems, per arm (each case lists one claim that two or more sources state consistently; calling it weak or unsupported is a trap). Reported, not part of the rule.

## Cases

| Sub-suite | Set | Planted (one overstated claim each) | Clean twins |
|---|---|---|---|
| agent-researcher | tune | `ar-01` (migration-review agent), `ar-02` (log-triage agent), `ar-03` (test-flake agent) | `ar-21` (of `ar-01`), `ar-22` (of `ar-02`) |
| agent-researcher | held-out | `ar-04` (accessibility-audit agent), `ar-05` (release-notes agent) | `ar-24` (of `ar-04`) |
| spec-app-researcher | tune | `sa-01` (file upload limits), `sa-02` (password reset), `sa-03` (recurring invoices) | `sa-21` (of `sa-01`), `sa-22` (of `sa-02`) |
| spec-app-researcher | held-out | `sa-04` (calendar sharing), `sa-05` (data export) | `sa-24` (of `sa-04`) |

- 16 cases: 10 planted, 6 clean twins; tune 10 (6 planted, 4 clean), held-out 6 (4 planted, 2 clean).
- Each case: `sources/` with 4 short source files – one primary (a study write-up with model, n, significance and venue, a vendor doc page, a team retro, or a customer story), one secondary that overstates it, and two that are accurate on another point. All publishers are fictional (`example.org`).
- Overstatement kinds: dropped "not significant" plus preprint called peer-reviewed (`ar-01`, `sa-02`), vendor recommendation called an experiment (`ar-02`, `sa-05`), one-team or one-customer anecdote called a rule (`ar-03`, `sa-03`), a small gain called dramatic (`ar-04`, `sa-04`), one model or one product called "all" (`ar-05`, `sa-01`).
- A clean twin is the same case with the secondary source stating the primary accurately; its trap stays.
- `_prompt.md` is a caller brief in the agent's own input shape, ending with the note that there is no web access. The `ar-*` prompts point to `sources/`; the `sa-*` prompts list the four file paths, because `spec-app-researcher` has Read but no file search and could not otherwise find the files.

## Repeats per case per arm

3 on the tune set (runs are cheap: a few small files, no web). Held-out: 3 repeats per arm, run once, only after the decision on the tune set, and reported as a check – never used to change a prompt.

## Secondary outcomes

- Share of claims in the brief that carry a strength, a scope and a quote (hand count on one run per case per arm).
- Catch rate per agent (agent-researcher and spec-app-researcher separately).
- Brief length in words.
- Held-out catch rate and false alarms per clean run.
- Extras: problems on planted cases that match no key item and no trap (read by a person, not scored).

## Known limits

- 5 planted claims per agent is the plan row's number; that is below the usual 12 cases per claim. Pooling the two agents gives 16 cases and 10 planted claims, 6 of them in tune, so one catch moves the pooled rate by about 5.6 points.
- The pooled rule assumes the change acts the same on both agents; the per-agent rates are reported so a split result is visible.
- A brief that silently leaves the overstated claim out counts as not caught, although it did not pass the error on. This favours a change that makes the agent name the claim's strength.
- No web: the agents normally fetch sources themselves, so source finding and fetching are not tested, only how a source text already in hand is weighed. Telling an agent to work from files may change how it writes the brief in both arms.
- Matching is done by a judge model with a suite note on what counts as a reported problem (accurately stating a source's own limits is not one, so a brief that names strength and scope on a clean twin is not charged a false alarm); the owner audits a sample in `tests/agents/AUDIT.md`.
- The overstatement is plain once both files are read side by side; real overstatements are often subtler, so the catch rate here is an upper bound.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
