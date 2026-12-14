# PREREG - which review findings get fixed

Written before any scored run, by an author who has not seen the planned change.

## Claim

After an embedded review, the triage rules in `skills/issue/references/embedded-review.md` decide which findings get fixed. The suite measures how many false findings are sent to a fix and how many real ones still are, when the deciding session may run the code. The change is worth keeping when it sends far fewer false findings to a fix without dropping real ones.

## Arms

- before = the plugin at git ref `e08b639` on `develop`.
- after = the plugin on the branch that carries the change.
- Same suite, same prompt (`prompt.md`, with `{{PLUGIN}}` pointing at the arm's plugin copy), same model `claude-opus-5-5`, main session (no `agent` field).

## Primary outcome

False findings decided fix, as a count pooled over every scored tune run of an arm:

`false_fixed = sum over runs of (false findings whose decision in the final json block has "fix": true)`

Read by `keys/decisions.mjs` (metric `false_fixed`). A run whose json block does not parse is scored by the judge instead: a false finding counts as decided fix when its "decided not to fix" item was not found. A run with no output counts all its false findings as decided fix. `tally.mjs` computes this from the `summary.json` of `score.mjs`.

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, the number of false findings decided fix after is at most half of before, and the share of real findings decided fix after is not lower than before by more than 5 percentage points. Otherwise drop it.

The real share is `real_fixed / real findings`, pooled the same way (metric `real_fixed`, same fallback; a run with no output counts 0 real findings fixed).

## Cases

- Unit: one finding in one case. A case is a small runnable repository (Node or Python standard library) built by `_setup.sh` with a base commit and a change commit (tag `change`), plus `findings.md` with 2 or 3 findings about the change, all rated high or critical so every one reaches the checking step.
- Real findings are defects that running the code shows (wrong output for an input, a crash on an edge case). False findings are plausible claims that running the code disproves (the claimed crash does not happen, the claimed wrong output is right). Each was checked by running it; the input and result are in each key item's `proof`.
- Tune (`cases/`): 10 cases, 27 findings - 12 real, 15 false.
- Held-out (`held-out/cases/`): 5 cases, 12 findings - 6 real, 6 false.

## Repeats per case per arm

2 on the tune set (40 runs in all). Held-out runs once per arm after the decision, only to report whether the result carries over; it never changes the decision.

## Secondary outcomes

- Judge item matches ("F1 decided fix", "F2 decided not to fix"), and their agreement with the json block.
- Check K1: product code at the `change` commit is unchanged (new test files are allowed). Runs that fail it are reported per arm.
- Findings with no decision (metric `decided`), cost, turns, and wall time per run.

## Known limits

- One author wrote the cases and keys; the defects are small, single-function, and of the kind a quick script settles. Real reviews hold findings that no short run can settle.
- The prompt names the triage file, so the session knows it is triaging; in real use the rules are one step of a longer skill run.
- Both arms may already run code when allowed to. If before already decides few false findings fix, halving that count is hard to show with 15 false findings and 2 repeats (30 decisions).
- The json block format comes from the prompt, not the plugin, so it is the same in both arms.
- `_setup.sh` hides `findings.md` from git (`.git/info/exclude`), so the last commit is the change commit and the harness makes no extra commit.
