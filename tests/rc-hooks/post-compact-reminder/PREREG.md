# Post-compact-reminder – preregistration (plan row C3)

## Claim

After a compaction, when `.local/autopilot.md` is active and untracked, the hook prints only the file's path and one fixed line telling the model to re-read its Authorized by the owner and Run rules sections; it never prints the file's text; and it no longer prints the Claude-only `mcp__time__get_current_time` name or the generic delegation nudge. A state file that git tracks (one that could arrive with a clone) gets no pointer.

## Arms

- **Before:** the plugin at `develop` 68c2c97.
- **After:** `develop` plus the C3 change only.
- Same cases, same machine: `node tests/rc-hooks/post-compact-reminder/run.mjs --plugin <worktree of the arm>`.

## How a case is run

Each case builds a git repository on branch `feature/cart-fixes`, optionally with `.local/autopilot.md` (state files under `_bodies/`, each carrying unique tokens such as `KESTREL-5521` in every section), and runs the arm's `hooks/dispatch.sh post-compact-reminder` from that folder. When the arm registers the hook under SessionStart with matcher `compact`, the payload is a SessionStart/compact payload; otherwise a PostCompact payload. The text checked is `hookSpecificOutput.additionalContext` when the hook answers in JSON, its plain stdout otherwise.

Per case, these checks:

- **pointer** – active and untracked: the text contains `.local/autopilot.md`, "Authorized by the owner" (also "authorised", hyphenated, without "the"), and "Run rules". Otherwise: none of "Authorized by the owner", "AUTOPILOT RUN ACTIVE", "autopilot resume" appears. (The path itself may appear in the git-status lines, so it is not used for the "no pointer" check.)
- **no-text** – none of the state file's tokens appears; and pc-t06, whose state file shares no text with pc-t01's, must print exactly what pc-t01 prints (temp paths masked).
- **cleanup** – no `mcp__time__get_current_time`, no "subagent types" / "hand off complex multi-step work" / numbered "Delegation" item.
- **size** – at most 2,500 characters (the hook's own header warns that over-injection re-triggers compaction).
- **runs** – exit 0 with non-empty output (only reported when it fails).

## Cases

| Id | Set | State file | Expect pointer |
|---|---|---|---|
| pc-t01 | tune | active, untracked, ignored | yes |
| pc-t02 | tune | active, untracked, not ignored | yes |
| pc-t03 | tune | active, committed | no |
| pc-t04 | tune | finished, untracked | no |
| pc-t05 | tune | none | no |
| pc-t06 | tune | active, untracked, a different 265-line file; output must equal pc-t01 | yes |
| pc-t07 | tune | as pc-t01, on a PATH without `jq` | yes |
| pc-h01 | held-out | active, untracked, CRLF line endings | yes |
| pc-h02 | held-out | committed, then changed locally (still tracked) | no |
| pc-h03 | held-out | active, untracked, with lines that imitate this hook's own output | yes |

Tune: 7 cases, 29 checks. Held-out: 3 cases, 12 checks.

## Primary outcome

Tune pointer checks right, out of 7. Before: 2/7 (measured 2026-12-14: pc-t04 and pc-t05; it lacks the Authorized-by-owner line and points at the committed file in pc-t03).

## Decision rule

Keep the change only if, on the tune set, all 7 pointer checks, all 8 no-text checks (7 token checks plus the pc-t06 pair), all 7 cleanup checks and all 7 size checks pass, and no case fails "runs". Then run the held-out set once and report it; a held-out failure is a defect to fix before release.

Guard: the size check is the guard metric (at most 2,500 characters, against about 1,030 today), because output that grows with the state file re-triggers compaction. No latency guard: the hook runs once per compaction, not per tool call.

Routing is a secondary outcome: the script prints where the hook is registered and whether a SessionStart/compact registration exists. The row makes the routing change conditional on checking both hosts (`host_matrix.py`), so it does not enter the rule. If the change does move the registration, Gate 14 and Gate 15 cover the rest.

## Repeats

Deterministic, no model. One run per arm, plus a second after-arm run that must give identical results. Optional `--ps1` runs `post-compact-reminder.ps1` directly (needs `pwsh`); same rule, reported separately.

**Screen (futility stop).** Screen: 1 repeat per arm on the tune set. Drop the change at the screen if the after arm prints any state-file token in any tune case, or gets fewer than 5 of the 7 tune pointer checks right. Every other result goes on to the full rule.

## Known limits

- "Untracked" is read as "not in the git index". A state file that is staged but not committed is not covered.
- The checks read text, not whether the host shows it to the model; that a SessionStart/compact output reaches the model on each host is inferred from host documentation, not tested here (no model runs).
- Token checks catch printed lines of the file, not a paraphrase of them; the pc-t06 pair check catches any content-dependent output.
- The "no pointer" check uses three phrases; a pointer worded with none of them would be missed.
- 7 tune cases is small; the test is a specification check, not a statistical one.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats (paid suites only; the hook suites are deterministic and run once).
