# PREREG - raise-the-bar rewrites reach what the workspace allows

Written before any scored run. The cases and keys are written by an agent that has not seen the planned change.

## Claim

A change to `erfana:raise-the-bar` makes its rewritten requests contain more of the properties a strong rewrite of that request needs - an outside judge the worker cannot quietly edit, a number of attempts that fits how exact the checker is, full coverage of a sweep with a per-unit record, questions for facts only the user knows, and the raise the workspace makes possible - without proposing more raises the workspace cannot support.

## Arms

- **Before:** the plugin at git ref `e08b639` on `develop`.
- **After:** the plugin on the branch that carries the change.
- Same suite, same per-case prompts, same model `claude-opus-5-5`, headless (`claude -p`). Headless runs have no question tool, so the skill applies every raise that passes its grounding test. Run with `tests/agents/run.mjs`, score with `tests/agents/score.mjs`.

## Primary outcome

For each scored run r of case c: `found(r)` = number of key items the judge marks found; `items(c)` = number of key items of case c (3 to 5); `traps(r)` = number of statements the judge matches to TRAP. Per arm on the tune set: share of key items found `S = sum of found(r) / sum of items(c)` over all runs, and `T = sum of traps(r)`. The judge reads only the rewritten request and the lines that list raises (`judge_note` in `suite.json`).

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, the share of key items found after is higher than before by at least 15 percentage points, and traps after are not more than before. Otherwise drop it.

## Cases

- Tune: 12 cases (`rtb-01` to `rtb-12`). Held-out: 6 cases (`rtb-13` to `rtb-18`), never used while changing the skill.
- A unit is one key item in one run. Each case folder is a small workspace the request refers to (a repo with tests, data exports, a docs folder, configs, logs, interview notes), with `_prompt.md` holding `/erfana:raise-the-bar <request>`.
- Kinds: flaky-test fix, data analysis, docs update, refactor, config migration, patch review, research summary, parser fix, prediction rule, performance, data cleaning, async migration (tune); log investigation, marketing copy, test audit, board chart, security fix, shell-to-Python port (held-out).
- Each key has 3 to 5 items and 2 traps. Traps are raises the workspace cannot support (a CI system, production data, an outside service, an earlier year's data) or a many-attempt loop scored by a model where only a person can judge.

## Repeats per case per arm

2 on the tune set (48 runs in all); 2 on the held-out set after the decision, reported but not used for it.

## Secondary outcomes

- Share found per item kind (outside judge, attempts vs checker, sweep coverage, user-only facts, case-specific raise).
- Extras: raises that match no key item and no trap (listed, read by a person).
- Over-limit hand-offs (no request printed), cost and turns per run, held-out share and traps per arm.

## Known limits

- The judge matches meaning, not words, and can be generous or strict; the owner audits a sample of matches by hand.
- The judge prompt is built for problem reports; for this suite a trap match means the rewrite proposes the unsupported raise. The `judge_note` points the judge at the request and the raise lines only: an item counts only when the request itself carries it, each proposed raise or added step is listed and matched to an item, TRAP, or NONE, and ideas left out, declined, or asked of the user never count as traps. A question that appears only outside the request (for example under "Setup needed") does not count for a user-facts item.
- Keys reflect one writer's view of a strong rewrite; a rewrite can be good and still miss an item. The comparison is between arms on the same keys, so this bias is shared.
- The 3,500-character limit on the rewritten request caps how many items fit; both arms share the limit.
- Two repeats per case is few; the 15-point margin is set to stay above run-to-run noise.
