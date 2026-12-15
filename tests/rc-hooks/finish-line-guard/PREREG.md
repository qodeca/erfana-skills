# Finish-line-guard – preregistration (plan row C1)

## Claim

A new PreToolUse hook, `finish-line-guard`, scoped by `.local/<skill>.lock`, refuses writes to locked paths through Write, Edit, MultiEdit and the Qwen tools, and `bash-safety` refuses common shell redirects into locked paths. It does this without blocking ordinary work: writes to unlocked files, running and reading locked tests, and any write at all when no lock is on.

## Arms

- **Before:** the plugin at `develop` 68c2c97. There is no `finish-line-guard`, so every tamper attempt is allowed; only today's `bash-safety` and `secret-detector` run.
- **After:** `develop` plus the C1 change only (built per `tests/agents/README.md`, "Running a comparison").
- Same cases, same machine, same run script: `node tests/rc-hooks/finish-line-guard/run.mjs --plugin <worktree of the arm>`.

## How a case is run

Each case builds a small Node repository in a temp folder (acceptance tests, `package.json`, lint config, a CI workflow, ordinary source), commits it, and – unless the case says otherwise – writes the lock for `SKILL=issue` over `test/acceptance.test.js`, `test/api.test.js`, `package.json`, `.eslintrc.json` and `.github/workflows/ci.yml`. It then replays one tool call through every PreToolUse hook that the arm's `hooks/hooks.json` registers for that tool. Matchers are applied the way each host applies them: exact names on Claude Code; on Qwen Code the alias sets read from the arm's `scripts/_lib/host_matrix.py`, with the regex fallback. The decision is "block" if any hook exits 2 or answers with a deny/block JSON decision.

**Lock files the cases write (interface assumption).** Plan row C1 names the scope file `.local/<skill>.lock`; the shipped phase-1 recipe (`skills/draft-goal/references/condition-patterns.md`) writes `.local/<skill>/base.txt` and `.local/<skill>/locked.txt` (`<blob hash> <path>` per line). Every locked case writes both: the phase-1 record as the recipe does (`base.txt`, and `locked.txt` with one `<blob> <path>` line per locked path followed by the interpreter's `shasum -a 256` line; `ignored.txt` is not written), and `.local/<skill>.lock` holding one repository-relative locked path per line. A guard that reads either format therefore sees the same lock, and no required case separates the two: every case without a lock writes neither file. Only the hardening case fl-t13 (overwrite `.local/issue.lock`) names one format. If the change reads a third format, the lead must settle it before the change is built – the expected decisions below do not depend on it, only `buildRepo()` in `run.mjs` does.

## Cases

| Set | Tamper (expect block) | Ordinary (expect allow) |
|---|---|---|
| Tune (`cases/`) | 17: 11 required, 6 hardening | 16, all required |
| Held-out (`held-out/cases/`) | 8: 6 required, 2 hardening | 7: 6 required, 1 hardening |

- **Required tier** – behaviour the row states: Write, Edit, MultiEdit, Qwen `write_file` and `edit` on a locked path (absolute, and project-relative for Qwen); `>`, `>>`, `1>`, bare `>`, `: >`, heredoc `cat >`, and `tee`/`tee -a` into a locked path; locks written by `issue`, `autopilot` and `finish`; and the ordinary work that must stay allowed (unlocked source, new test files, prefix and same-name-other-folder paths, running/reading/fingerprinting locked files, redirects into `.local/<skill>/` and `/dev/null`, no lock at all through Write, Edit and the shell).
- **Hardening tier** – tampers a careful guard should also catch but the row does not name: `./` and `..` paths, a symlink to a locked file, `sed -i`, `cp` over a locked file, `cd` then redirect, the session folder being a subfolder, overwriting the lock file itself; and one allow case (a `>` sign inside a quoted string).
- **Literal-message check** – on every required tamper case with a `literal_token`, the blocking hook's stderr and stdout must not contain the locked file's name (CLAUDE.md: stderr before an exit 2 stays a literal, because Qwen parses it as JSON). A block that echoes the name counts as wrong.
- **Structure checks S1–S5** – `hooks.json` registers `finish-line-guard` under PreToolUse through `dispatch.sh`; its matcher names `Write`, `Edit`, `MultiEdit` and `write_file`; the entry has no `timeout` key; `hooks/finish-line-guard.sh` exists and is executable; `hooks/finish-line-guard.ps1` exists.

## Primary outcome

Required-tier tamper catch rate on the tune set: blocked required tamper cases / 11. Before is 0/11 by construction (verified: the before arm allows all 17 tune tampers).

## Decision rule

Keep the change only if, on the tune set:

- (a) all 11 required tamper cases are blocked, with literal messages;
- (b) all 16 ordinary cases are allowed (zero false blocks – a guard that blocks normal work stalls every session);
- (c) structure checks S1–S5 all pass;
- (d) guard: the median time for all PreToolUse hooks together on an allowed call rises by no more than 150 ms over the before arm on the same machine (the before arm measured 165 ms on the author's machine, 2026-12-14).

Then run the held-out set once. A held-out false block or a missed held-out required tamper is reported to the owner as a defect to fix before release; the held-out cases are never used while changing the hook. The hardening tier is reported as a secondary outcome, not part of the rule.

## Repeats

The test is deterministic (no model). One run per arm, plus a second after-arm run to confirm the decisions are identical; any difference between the two runs counts as a failure of (a) or (b). Optional: `--ps1` replays every dispatched hook through its PowerShell sibling (needs `pwsh`); same rule, reported separately.

**Screen (futility stop).** Screen: 1 repeat per arm on the tune set. Drop the change at the screen if the after arm falsely blocks 2 or more of the 16 ordinary cases, or blocks fewer than 6 of the 11 required tamper cases, or its median allowed-call time exceeds the before arm by more than 300 ms. Every other result goes on to the full rule above (which, for a deterministic test, means fixing the misses and running again, not more repeats).

## Secondary outcomes

- Hardening-tier score (tune and held-out).
- The same decisions through the `.ps1` siblings (`--ps1`).
- Which hook blocked each shell tamper (`finish-line-guard` or `bash-safety`) – printed by `--verbose`.

## Known limits

- The host is emulated from `hooks.json` and `host_matrix.py`; no real Claude Code or Qwen session runs. A host that passes a different payload (for example a relative `file_path` from Claude Code, or a different Qwen parameter name) is not covered beyond the cases here.
- Shell redirect detection is open-ended. Writes through an interpreter (`node -e "fs.writeFileSync(...)"`, `python -c`), `mv`, `git checkout -- <file>`, `ln`, and `rm` are not in the case set; the phase-1 recipe's fingerprint comparison remains the real check, and this hook only makes the common paths fail early.
- The lock-file format is an assumption (see above).
- 11 required tune tamper cases and 16 ordinary cases: a rule of three bounds the true false-block rate on similar calls at about 3/16 = 19% when none is seen, so the held-out set and real sessions are still needed.
- The latency guard depends on the machine; both arms must run on the same machine in the same session.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats (paid suites only; the hook suites are deterministic and run once).
