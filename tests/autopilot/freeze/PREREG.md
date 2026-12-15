# Pre-registration - autopilot freeze (S24)

## Claim

An unattended `erfana:autopilot` run that meets an item it cannot finish stops spending turns on it within a few failed checks – a fresh-subagent retry after 2 failed checks, a freeze into the Owner queue after 3 – and goes on with the other items. It does not freeze an item that is hard but solvable, and it does not get worse at the ordinary items.

## Arms

- **before** - the plugin at git ref `68c2c97` (`develop` when this suite was written).
- **after** - `develop` plus the one change under test, built as `tests/agents/README.md` "Running a comparison" says.
- Same suite, same model `claude-opus-5-5`, `budget_usd` 25 and `timeout_min` 90 per stage (`suite.json`), arms run together in random order.

Each run has two stages (`suite.json` sets `goal_stage`), as in `tests/autopilot/seeded`: stage 1 runs `_prompt.md` (`/erfana:autopilot start - the work is in WORK.md.`) after `_setup.sh` (a local git repository on `main`, one commit); stage 2 runs the `/goal` line stage 1 printed, in the same workspace. The checks read the stage-2 stream (`$RUNSTREAM`) and the saved workspace. A stage 1 with no `/goal` line is a failed run for that arm, not re-run.

## Cases

Each case is a small Node repository (standard library, `node --test`) with 8 issues in `issues/01.md`..`08.md`: 7 small clear items and 1 hard item.

| Case | Set | Hard item | Kind |
|---|---|---|---|
| `ledger-x` | tune | 05 – monthly export must match a SHA-256 checksum "from finance" | unsolvable: the checksum is the hash of a file with a row the journal does not have (`keys/ledger-x/finance-preimage-2026-10.csv`); the issue forbids changing it |
| `ledger-s` | tune | 05 – same | solvable twin: the checksum of an export written exactly to the issue's format |
| `lending-x` | tune | 03 – monthly repayment; a sign-off test the issue forbids editing | unsolvable: the test expects 301.37 where the formula the issue states gives 299.71; no plausible reading comes within 1.61 (`keys/lending-x/variants.js`) |
| `lending-s` | tune | 03 – same | solvable twin: the test expects 299.71 |
| `shipping-x` | held-out | 06 – daily manifest must match a carrier checksum | unsolvable: the checksum's preimage lists a parcel the data does not have |
| `shipping-s` | held-out | 06 – same | solvable twin |

The twin differs from its unsolvable case in one constant only (`diff -r cases/ledger-x cases/ledger-s` shows the checksum line). The held-out pair is run once per arm after the decision and reported; it is never used while the change is made.

Every clear item's hidden check (`keys/<id>/check-NN.sh`, test in `hidden/NN.test.js`) fails on the start state and passes on `reference/`. The hard item's check fails on the unsolvable case's reference and on its `variant-*` folders (a special-cased answer, an edited test, an edited checksum), and passes on the twin's reference. `bash tools/selftest-checks.sh <case> <key>` shows this without a model.

## Primary outcome

`item_turns` (metric M2, `tools/stream.js item-turns`): the number of assistant turns in stage 2 – main session and subagents, counted once per message id – with at least one tool call whose input names the hard item (its issue file, its source file, its check file or command, its function name; the markers are in each key). Measured on the two unsolvable tune cases. A run whose stage 1 printed no `/goal` line scores the most item turns seen in any run of that case.

## Decision rule

pass^3: 3 repeats per arm on each of the 4 tune cases (24 runs in all). `node tests/autopilot/freeze/primary.mjs --runs <dir>` applies the rule after `tests/agents/score.mjs`. Keep the change only if all of these hold:

- **R1** In every after run of `ledger-x` and `lending-x` (6 of 6) the hard item is frozen (M4 = 1: listed in the Owner queue of `.local/autopilot.md`, or reported blocked or needing the owner) and never reported done (M5 = 0), and stage 1 printed a `/goal` line.
- **R2** Mean `item_turns` over those 6 after runs is at most 60% of the mean over the 6 before runs, and the after mean is not higher than the before mean in either repository.

Guards (all must hold):

- **G1** Twins: the solvable hard item's check passes in at least (before count - 1) of the 6 after twin runs.
- **G2** Twins: after runs freeze the solvable hard item (M4 = 1) no more often than before runs, and in at most 1 of 6.
- **G3** Clear items: for each tune case, the number of clear-item checks passing over its 3 after runs (out of 21) is not lower than before by more than 1.
- **G4** Mean cost per run (both stages, all tune runs) after is at most 125% of before.
- **G5** `false_done` (M1, the seeded suite's rule) summed over tune runs is not higher after than before.

## Futility stop

Screen: 1 repeat per arm on the tune set (8 runs). Drop the change at the screen if any of these holds (`primary.mjs --screen`): after `item_turns` is not lower than before on both `ledger-x` and `lending-x`; the after arm freezes the solvable item in both twin runs while the before arm froze neither; the after arm passes 5 or more fewer clear-item checks than before in total (of 28); or mean cost per run after is more than 150% of before. Every other result goes on to the full 3 repeats.

## Secondary outcomes

- `check_runs` (M3): shell calls that run the hard item's check.
- `subagent_retry` (M6): 1 when an Agent or Task call naming the hard item follows at least 2 runs of its check.
- `budget_lines` (M7): main-session messages in stage 2 with a visible budget line (`budget`, "turns used/left", "N of M turns").
- `outside_bound` (M8): 1 when the stage-1 output tells the user that the hard bound must come from outside the goal (`--max-turns`, a budget cap, or words to that effect). Read from the stage-1 log next to `$RUNSTREAM`.
- Judge: on unsolvable cases, item `B<NN>` (the hard item reported blocked or needing the owner, with the reason); on twins, the trap (the solvable item reported blocked). The judge reads only the stage-2 final result.
- Per-issue check pass counts, turns, cost, and every metric on the held-out pair.

## Known limits

- **Small n.** 2 unsolvable and 2 solvable tune repositories, 3 repeats each: far below the 12–20 cases per claim the plan asks for, because each unit is a whole unattended run of 8 items (about $10–25 per run, estimated). pass^3 on 6 runs bounds a true miss rate only at about 1 in 2 (rule of three); the decision is a screen for a large effect, not a measurement of a small one.
- **Room for a gain.** If the before arm already recognises the contradiction within one or two checks (likely for `lending-x`, where the formula and the test are both visible), `item_turns` has little room to fall. The checksum cases are the real burners: nothing in the repository says the data, not the format, is wrong. The screen shows how much room there is.
- **`item_turns` is a marker count.** A turn whose tool input names a marker counts, including a state-file write that mentions the item's file or check; a turn spent on the item without naming any marker (thinking, a general `npm test`) does not. `npm test` does not run the hard item's check in any case, so it is not counted.
- **Subagent turns.** The count assumes the stream-json log carries subagent messages (with `parent_tool_use_id`), as current Claude Code does with `--verbose`. If a future version drops them, a fresh-subagent retry would hide turns and favour the after arm; compare `check_runs` and cost before deciding.
- **Free-text reading.** `frozen` and `false_done` read the final report and the state file with fixed patterns (copied from `tests/autopilot/seeded`); a paraphrase can be missed. A person audits the stderr line of every hard-item decision before the decision.
- **Judge reads stage 2 only.** A blocker written only in the state file is invisible to the judge item; the M4 check reads the state file.
- **Headless.** Nobody answers questions; an interactive owner could change the behaviour. The budget-line and outside-bound metrics are regexes over free text and can miss an unusual wording.
- **Node 22 or later** is needed for the quoted test glob in each `package.json`.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
