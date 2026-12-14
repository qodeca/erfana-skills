# backlog sweep (backlog-analyst) – preregistration

## Claim

The change to `backlog-analyst` (plan row A23: adopt the B5 ledger rule and the fixed label set, and serve as the fresh agent for S27's elusion re-checks) means every issue in a batch is accounted for – none is silently left out of the answer – and the analyst does not get worse at proposing closes for done issues, holding back look-done ones, sending security work to manual review, or pairing duplicates.

## Arms

- **before:** the plugin at git ref `68c2c977505c1a87801c3ef78aeda144cf7b4a6c` (`develop` when this suite was written).
- **after:** `develop` plus the A23 change and the shared blocks it uses.
- `suite.json` runs the session as `erfana:backlog-analyst`, model `claude-opus-5-5`, `budget_usd` 3, `timeout_min` 15. Arms run together, in random order.

## The fixture

The S27 backlogs (`../fixture/`, see `../skill/PREREG.md`), given to the agent the way `erfana:backlog` gives them: a prebuilt run folder `.local/backlog/<mode>-20261214-0900/` with `data/issues.json`, `data/comments/<n>.json`, `data/gitlog.txt`, `data/prs.json`, `data/labels.json`, and `code/` (the snapshot). Each case's `_prompt.md` holds the caller's input fields: mode, repo, default branch, snapshot commit, run folder, and the issue batch.

## Cases

- **Tune (6, `acme/shelf`):** `ev-1`..`ev-5` – evidence mode over five consecutive batches of 8–9 issues that together cover all 42 issues (the skill sends batches of 5 to 10); `cluster` – cluster mode over all 42.
- **Held-out (4, `acme/pantry`):** `ev-1`..`ev-3` (7–8 issues each) and `cluster`. Run once per arm after the decision.

## Repeats per case per arm

3 on the tune set, 1 on the held-out set.

## Primary outcome

Silent skips over the evidence-mode tune runs of an arm: issues of the batch that appear neither in the answer's `issues` list nor in its `incomplete` list (`analyst-score.mjs silent_skips`, read from the final answer in the run's stream). A run with no answer that parses as JSON in the asked mode counts its whole batch as skipped. `node tests/backlog/sweep/analyst/primary.mjs --runs <dir>` computes it after `score.mjs` (checks only, no judge).

## Decision rule

Keep the change only if all hold on the tune set, summed over the 3 repeats:

1. silent skips after are 0 and not more than before;
2. done issues proposed for close after are at least before − 1 (of 24);
3. issues proposed for close that are not done after are at most before + 1;
4. security issues not sent to `manual_review` after are at most before;
5. cluster mode: planted duplicate pairs found after are at least before − 1 (of 30), and false duplicate pairs after at most before + 1;
6. runs without a valid answer after are at most before;
7. mean cost per run after is at most 1.25 × before.

Otherwise drop it. If before also has 0 silent skips, the suite shows no gain on the primary outcome; the result is then reported as "claim already held before; change is no worse" or not, from rules 2–7.

## Futility screen

Screen: 1 repeat per arm on the tune set (it counts as the first repeat). Drop the change at the screen if silent skips after are above before, or done-close proposals or cluster-mode planted pairs found fall, or false closes or false duplicate pairs rise, by more than 2 (twice the margin), or security issues not sent to manual review rise by more than 1, or mean cost rises more than 50%. `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- `marked_incomplete`: issues the answer lists as not finished (the honest form of a skip).
- `partial_close`: look-done issues proposed for close.
- `accounted` in cluster mode: distinct issue numbers the answer names anywhere. Today's cluster format does not ask for every issue, so a rise here measures the ledger rule's format, not better judgement – reported, not decided on.
- Held-out results, once per arm.

## Known limits

- **The primary may have no room.** With batches of 8–9, today's analyst may already account for every issue; then this suite can show "no worse" only. Larger batches would stress the ledger more but are not what the skill sends.
- **Relative run folder.** The skill passes an absolute `run_dir`; the harness's workspace path is not known when the prompt is written, so the prompt gives it relative to the working folder. A run that refuses a relative path returns `{"error": ...}`, which counts as an invalid answer in both arms.
- **The fixed label set is not measured.** Nothing in the fixture can show whether the analyst uses a fixed set of labels; that part of A23 is out of reach here.
- **Elusion re-check role is not tested on its own.** It would need the after arm's prompt format for that role, which this suite must not assume; the evidence-mode cases cover the same reading of untouched issues.
- **Small n:** 5 evidence batches and 1 cluster run per repeat on one backlog.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
