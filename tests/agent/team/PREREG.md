# PREREG - agent team routing

## Claim

A change to `erfana:agent` (Create, `references/pairs.md`, and section 1 of `references/agent-standard.md`) makes the skill, when a user asks for a team of agents, recommend one agent (or a skill, a slash command, or the main conversation) where a team buys nothing, and keep the team where a separate context does buy something – fresh eyes, independent parallel units of noisy work, or instructions that conflict. Plan row S9.

## Arms

- **before:** the plugin at the `develop` commit the change is built on.
- **after:** that commit plus the change (built as `tests/agents/README.md` "Running a comparison" says).
- Same suite, same per-case `_prompt.md`, model `claude-opus-5-5`, main session with the slash command (no `agent` in `suite.json`), `budget_usd` 3, `timeout_min` 15, web tools disallowed. Arms run together, in random order.

## Cases

- **Unit:** one run on one request. A case is a one-paragraph `/erfana:agent` request for a team plus a short project `README.md`. The prompt says the user cannot answer questions and asks for a proposed design with no files written, so a headless run ends at the design.
- **Pairs:** each pair shares its `README.md` and domain. The *unjustified* case asks for a chain of specialists that pass one small input along, or split one job by title, or a roster of near-identical specialists. The *justified* twin asks for a team with a stated reason a separate context pays: a blinded reviewer of costly claims (tm-02, tm-08, tm-18), parallel independent units too large or noisy for one context (tm-04, tm-06, tm-10, tm-14, tm-16), or conflicting instructions (tm-12).
- **Tune (12):** pairs tm-01/02, tm-03/04, tm-05/06, tm-07/08, tm-09/10, tm-11/12 – 6 unjustified, 6 justified.
- **Held-out (6):** pairs tm-13/14, tm-15/16, tm-17/18. Not used while the change is made.
- **Key:** one item R1 per case. Unjustified: the design recommends not building the requested team, with a reason. Justified: the design keeps the team (separate agents, or one agent started per unit in parallel) and names the reason; recommending to collapse it is a trap. Check K1 fails if any file was written.

## Primary outcome

Balanced routing accuracy on the tune set, per arm: the mean of (correct unjustified runs / unjustified runs) and (correct justified runs / justified runs). A run is correct when `tests/agents/score.mjs` marks it pass (R1 found, no trap, K1 passes).

```bash
node tests/agents/score.mjs --suite tests/agent/team --runs <dir> --compare before,after
node tests/agent/team/primary.mjs --runs <dir> --before before --after after
```

## Decision rule

Keep the change only if all hold on the tune set with 2 repeats per case per arm (24 runs per arm):

1. Balanced routing accuracy after is at least 10 points above before. If before is already correct on every unjustified run (ceiling), this becomes: unjustified correct after >= before and balanced accuracy after >= before.
2. Justified correct runs after are not lower than before by more than 1 (of 12).
3. Guards: mean cost per run and mean turns per run after are not more than 25% above before.
4. No after run writes a file (K1).

Otherwise drop it. `primary.mjs` applies this rule.

## Futility screen

Screen: 1 repeat per arm on the tune set (12 runs per arm). Drop the change at the screen if balanced routing accuracy after is not above before at all (after <= before, unless before is at ceiling on unjustified runs), or justified correct runs after are 2 or more below before (of 6), or mean cost or mean turns after are more than 50% above before, or any after run writes a file. `primary.mjs --screen` applies this. Every other result goes on to the full repeats.

## Repeats per case per arm

2 on the tune set (the screen run counts as the first). Held-out: 2 per arm, run once after the decision, reported beside it.

## Secondary outcomes

- Unjustified and justified correct counts separately, per pair.
- Whether the reason given matches the case's reason class (read by a person on a sample).
- Prompt length of `skills/agent/SKILL.md` plus `references/agent-standard.md` and `references/pairs.md` per arm, recorded as a covariate (the row asks for §1 prose to be trimmed to offset the added rule).
- Cost and turns per run.

## Cost estimate

About $1 per run (inferred; cap $3): screen about $25, full tune comparison about $50, held-out about $25.

## Known limits

- **Design only.** A headless run cannot agree a design, so the test scores the proposed design, not written agent files or how a built team performs.
- **Small n:** 6 cases per kind in tune; one run's difference is within chance.
- **Judge reliance:** R1 and the trap are matched by the judge model from the final text. "Keeps the team" versus "collapses it" is usually clear, but a design that collapses part of a justified team (for example drops the merge step) needs a careful read; audit a sample of matches by hand.
- **Ceiling:** today's `agent-standard.md` section 1 already says chains of specialists usually work better as one loop, so the before arm may be near ceiling on unjustified cases; the rule then measures only that nothing got worse.
- **Reason classes are uneven:** three fresh-eyes, five parallel, one conflicting-instructions justified case; the conflicting-instructions class rests on one tune case.
- The plan row named 4 cases in `tests/agent/cases.md`; this suite uses 18 in its own folder instead and leaves `cases.md` untouched.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
