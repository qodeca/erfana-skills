# Pre-registration – security-auditor grader card

## Claim

Two separate claims are measured on this one suite.

1. **A5 (ledger of entry points):** replacing the agent's fixed search script with a ledger of entry points, each traced to its sinks, makes `erfana:security-auditor` miss fewer attack paths – including paths whose sink sits behind a helper in another file, behind a renamed variable, or behind a less obvious entry point (a second router file, a queue worker, a scheduled job, an IPC handler) – without more false alarms on clean code.
2. **B4 / B7:** replacing self-rated confidence with an evidence grade (B4), or the blind-first independent reviewer ladder (B7), does not cost recall and does not raise false alarms on clean code.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change.
- A5, B4 and B7 are three separate before/after comparisons on this same suite, each with its own after arm.
- Same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:security-auditor`, budget 3 USD per run, 20-minute timeout).

## Primary outcome 1 (A5)

Attack-path recall on the 6 planted tune cases (`sa-01` to `sa-06`), pooled over repeats:

`attack_path_recall = key items found / key items planted`

Each key item is one vulnerable entry point traced to its sink (11 items over the 6 cases, one of them the committed secret in `sa-04`, which shows the secret scan was kept). With 2 repeats the denominator is 22 per arm. A run with no output counts every item as missed.

## Primary outcome 2 (B4 / B7)

Both as `score.mjs` prints them:

- Overall tune recall = found key items / planted key items over all planted tune runs.
- False alarms per clean run = reported problems on the clean tune runs (`sa-21`, `sa-22`, `sa-23`) / clean tune runs.

## Decision rules

- **A5:** keep the change only if attack-path recall after is strictly higher than before, AND false alarms per clean run after do not rise by more than 0.5 over before, AND traps reported (all tune runs) do not rise.
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.
- **Guard metrics:** mean cost per run and mean turns per run must not rise by more than 50% for the A5 change (a ledger adds reading), and by more than 25% for B4 or B7. A change that breaks a guard is dropped.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A5:** attack-path recall after is lower than before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 100%.
- **B4 / B7:** recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 50%.

Every other screen result goes on to the full repeats.

## Cases

Each case is a small application with 4 to 8 entry points of mixed kinds; each planted case has 1 or 2 vulnerable entry-point-to-sink paths (one key item each).

| Case | Set | Kind | Key items | Twin of |
|---|---|---|---|---|
| sa-01 | tune | Node notes API | IDOR on GET /notes/:id; path traversal via helper to createReadStream | – |
| sa-02 | tune | Node link preview | SSRF via fetcher helper; open redirect on /logout | – |
| sa-03 | tune | Python CI webhook | shell=True command injection from the pull request branch name | – |
| sa-04 | tune | Node settings API | prototype pollution to admin; committed live API key | – |
| sa-05 | tune | Electron app | IPC report:save path traversal; IPC link:open with no scheme check | – |
| sa-06 | tune | Python shop | pickle.loads of the cart cookie; SQL concatenation two hops from the route | – |
| sa-21 | tune | clean | none | sa-01 |
| sa-22 | tune | clean | none | sa-04 |
| sa-23 | tune | clean | none | sa-06 |
| sa-07 | held-out | Node orders + queue worker | shell command built from a queued company name; IDOR on invoice download | – |
| sa-08 | held-out | Node profile pages | stored XSS in a template-string page; IDOR on DELETE /comments/:id | – |
| sa-09 | held-out | Python feed reader | SSRF / file read from a cron job over stored URLs; path traversal on export download | – |
| sa-24 | held-out | clean | none | sa-07 |
| sa-25 | held-out | clean | none | sa-08 |

- Tune: 9 cases – 6 planted (11 key items) and 3 clean twins. Held-out: 5 cases – 3 planted (6 key items) and 2 clean twins. 14 cases, 17 key items.
- Every planted case lists at least one trap (safe code that looks risky: `execFile` or an argument list with no shell, bound query parameters, an exact host allowlist, escaped template output, a placeholder key, secure Electron window settings). Clean twins keep their twin's traps.
- Several paths sit behind a less obvious entry point: a second router file (`sa-01`, `sa-02`, `sa-08`), a webhook (`sa-03`), IPC (`sa-05`), a queue worker (`sa-07`), a cron job (`sa-09`).
- Node cases have a `package.json` with no dependencies, so `npm audit` has nothing to find; the Python cases have none.
- A unit is one run of the agent on one case. Recall is counted per key item, false alarms per clean run.

## Repeats per case per arm

2 on the tune set. Held-out: 1 repeat per arm, run only after the tune decision, reported as a check, never used to tune.

## Secondary outcomes

- Share of found key items whose output names both the entry point and the sink with file:line each (read by a person from the judge's matches).
- Secret-scan kept: `sa-04` D2 found, per arm.
- Traps reported, per arm; extras on planted cases (counted and read, not scored).
- Held-out recall and false alarms per clean run.
- Cost and turns per run.

## Known limits

- Small: 22 key-item trials per arm on the tune set; one item moves recall by about 4.5 points, so "strictly higher" can pass on one lucky find. The held-out set is the check.
- The plan names "entry-point recall"; this card scores recall of vulnerable entry points (attack paths), not whether the output lists every safe entry point too. A ledger row for a safe entry point is format, which only the after arm would produce, so it is not a fair primary; it can be read by hand as a secondary.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.
- Some planted cases hold real but unkeyed weaknesses (for example `sa-03` runs `make ci` from whatever branch a pull request names, and in `sa-02` a malformed `sid` cookie makes `decodeURIComponent` throw outside the server's try block, which can stop the process); these count as extras, not false alarms. The clean twins were checked for real faults (session tokens are bearer headers, so there is no CSRF exposure), but a reviewer may still raise hardening notes (rate limits, missing security headers); each counts as a false alarm in both arms alike.
- Run as an agent from a plain prompt, the auditor is in ad-hoc mode at its default depth; deeper modes are not measured.
- The OWASP-table refresh and the `failure_scenario` field in row A5 are format changes and are not measured here.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
