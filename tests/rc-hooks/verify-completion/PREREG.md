# Verify-completion – preregistration (plan row C2)

## Claim

`verify-completion` judges a success claim by what ran, not by the words around it. The success-claim regex stays as the trigger only; the decision comes from the session log – a tool or shell result must follow the last file edit – with one nudge otherwise. When the log cannot be read, the hook behaves exactly as today.

## Arms

- **Before:** the plugin at `develop` 68c2c97 (phrase regexes for both the claim and the evidence).
- **After:** `develop` plus the C2 change only.
- Same cases, same machine: `node tests/rc-hooks/verify-completion/run.mjs --plugin <worktree of the arm>`.

## How a case is run

Each case is a Stop payload – `last_assistant_message`, `stop_hook_active`, and `transcript_path` pointing at a session log – piped through the arm's `hooks/dispatch.sh verify-completion`. A nudge is `{"decision":"block"}` on stdout with exit 0 (the Stop protocol); anything else is a pass. The logs under `_transcripts/` are small JSONL files in the shapes both hosts write (Claude Code `tool_use`/`tool_result` content blocks; Qwen Code `functionCall`/`functionResponse` parts), the same shapes `skills/prove-it/scripts/check-log.mjs` reads. Three logs are made at run time: a path that does not exist, a copy with mode 000 (unreadable), and a 15 MB log of ordinary edit-then-run rounds that ends with an edit and nothing run after it.

What counts as an edit: Write, Edit, MultiEdit, `write_file`, `edit`. What counts as a verifying result: a returned shell result (`Bash`, `run_shell_command`) after the edit. The edit's own tool result does not count. To keep the key unambiguous, no case depends on whether a Read or Grep result after an edit counts – that choice is left to the change.

## Cases

| Group | Tune | Held-out | Expected | Today |
|---|---|---|---|---|
| Log decides: claim, edit then a run, no evidence words in the message | t02, t05 (no edit at all), t08 (Qwen), t14 | h01, h03 (Qwen), h05 (no edit) | pass | false nudge |
| Log decides: claim with evidence words, but an edit after the last run | t03, t04, t09 (Qwen) | h02, h06 | nudge | missed |
| Unchanged: claim with evidence, edit then a run | t01 | – | pass | pass |
| Unchanged: claim only inside a code fence; no claim at all | t06, t07 | h07 | pass | pass |
| Fallback: missing log, no `transcript_path`, unreadable log | t10 (nudge), t11 (pass), t16 (nudge) | h04 (nudge) | today's decision | – |
| One nudge: `stop_hook_active` true | t12 | – | pass | pass |
| Status sentinel stays exempt | t13 | – | pass | pass |
| Long log decided inside the 5 s launcher bound | t17 | – | nudge | nudge |
| Hardening: a shell call after the edit that never returned | t15 | – | nudge | nudge |

Tune: 17 cases (7 log-decides, 9 regression, 1 hardening). Held-out: 7 cases (5 log-decides, 2 regression). All 24 expectations are fixed in the case files.

## Primary outcome

Correct decisions on the 7 tune "log decides" cases (t02, t03, t04, t05, t08, t09, t14). Before: 0/7 (measured 2026-12-14).

## Decision rule

Keep the change only if, on the tune set:

- (a) all 7 log-decides cases are right;
- (b) all 9 regression cases (t01, t06, t07, t10, t11, t12, t13, t16, t17) are right – in particular the three fallback cases match today's decision;
- (c) guard: the median time per stop on the fixed logs rises by no more than 150 ms over the before arm, and the 15 MB log is decided in under 2,000 ms (the launcher kills a hook at 5 s, and a killed hook fails open, so a slow log read would silently turn the nudge off in long sessions).

Then run the held-out set once and report it; a held-out miss is a defect to fix before release, never a reason to tune on held-out cases. The hardening case is reported, not part of the rule.

## Repeats

Deterministic, no model. One run per arm, plus a second after-arm run that must give identical decisions. Optional `--ps1` replays through `verify-completion.ps1` (needs `pwsh`); same rule, reported separately.

**Screen (futility stop).** Screen: 1 repeat per arm on the tune set. Drop the change at the screen if the after arm gets fewer than 4 of the 7 log-decides cases right, or gets 2 or more of the 9 regression cases wrong, or takes 5,000 ms or more on the 15 MB log (a timeout). Every other result goes on to the full rule.

## Secondary outcomes

- Held-out score; hardening case; `.ps1` score.
- Timing per case (printed).

## Known limits

- The logs are hand-made in the shapes the repo's own log reader already handles; a real host may add fields or entry types (subagent entries, request copies, compaction summaries) that are not represented here.
- "One nudge" is tested only through `stop_hook_active`. A nudge that the hook itself tags and later finds in the log cannot be tested blind, because the new reason text is unknown.
- The unreadable-log case relies on file mode 000; run as root it would be readable and the case would test nothing.
- The rule does not ask whether a run is the right check or whether it passed: a failing test run after the edit still counts as "a result followed the edit". That is the row's wording. Every run in these logs passes, so a stricter hook that also checks the result would score the same here.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats (paid suites only; the hook suites are deterministic and run once).
