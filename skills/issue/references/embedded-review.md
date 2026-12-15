# Embedded review and fix (QG-4a, QG-8, QG-11a)

Implement reviews its own work without stopping for the user: it fans out reviewer agents in parallel, has a separate checker test the serious findings, fixes what holds up, and lets a separate judge decide when the rest is good enough. It runs three times:

- **QG-4a** reviews the design; **QG-4b** is the judge's ruling on those findings, and the design is revised before any code is written.
- **QG-8** reviews and fixes the implementation.
- **QG-11a** reviews and fixes the whole change set just before UAT.

Tier 1 runs only QG-8. The embedded reviews are agent fan-outs started from this skill – never `/erfana:lens-review` or any other skill or command, which would re-enter skill-level work and pour a second fan-out into this conversation.

## 1. Pick the lenses

| Reviewer | Include when |
|---|---|
| `architecture-reviewer` | Always; with the `refactor` label, or when a reviewer flags structural debt, also ask it for a refactoring plan |
| `solution-reviewer` | Always |
| `security-auditor` | Always – security is never dropped from a review |
| `code-reviewer` | Implementation reviews (not the design-only QG-4a) |
| `code-reviewer` (coverage lens) | Implementation reviews – a second brief for missing scenarios and coverage gaps; `test-writer` writes the tests, so it does not review them |
| `ux-reviewer` | The change touches the UI |

Start three to five reviewers in one message, in parallel, and no more than five per gate: copies of one model share blind spots, so a sixth reviewer of the same kind adds agreement, not evidence. Spread them across lenses rather than repeating one. Never report agreement as strength ("4 of 5 reviewers agreed"): a finding stands on its evidence, not its votes. Start them and keep their results by [the fan-out rules](../../expert-panel/references/fan-out.md) (read from the plugin, never from the working folder), with the run folder under `.local/issue/` and the gate (QG-4a, QG-8, QG-11a) and round in the manifest, so a compaction mid-review loses no finding and a resumed run starts only the missing reviewers. `code-reviewer`, `security-auditor`, and `ux-reviewer` hold a shell: unless shell calls are pre-approved, tell them not to run commands, because a background agent cannot show an approval prompt. The main-session fallback never replaces `security-auditor`: a review by the session that wrote the code is not independent, so its gate goes to the user as above. A reviewer that stalls is recorded as "not reviewed" and the run continues with the others' findings – except `security-auditor`: start it once more, and if it stalls again the gate fails and goes to the user.

## 2. Brief each reviewer

Each reviewer gets a self-contained brief: the target (the plan, or the change-set file list), the issue and its acceptance criteria, the plan, its lens, and what it is not responsible for. It does not get the builder's reasoning or what the gate decides – a reviewer that knows the stakes judges less independently. It returns findings with severity (`critical`, `high`, `medium`, `low`), file, line, quoted text, the problem, and a fix. Only when web calls are pre-approved for agents does it look something up on the web, and only for a genuine unknown; otherwise it does not search and reports a finding that rests on an outside fact as `needs external check`.

## 3. Consolidate

Merge duplicates, number the findings F1…Fn, and map every severity onto the four levels. A missing or unknown severity counts as `critical` – a finding is never dropped because its label was odd.

## 4. Check the critical and high findings

A reviewer asked to look for problems reports some that are not real, and a fix for a problem that is not there adds code and risk. Before anything is fixed, send the critical and high findings to `finding-verifier` in batches of at most eight, the batches in parallel, each with the target, the issue and its acceptance criteria, and the plan – not the reviewers' reasoning or the builder's. It rules each finding **confirmed**, **rejected**, **not proven**, or **needs external check**, with the text that shows it.

| Ruling | What happens |
|---|---|
| Confirmed | Fixed now (step 5) |
| Not proven, and it turns on runtime behaviour (an input, a state, a timing) | Settled by experiment – step 4a |
| Not proven, and no run could settle it | Fixed now (step 5) – a serious finding nobody could disprove is treated as real |
| Needs external check | Looked up in the main session (fan-out rules, section 6), ruled there, then handled as that ruling |
| Rejected | Not fixed; listed in the final account with the ruling's reason and quote |
| Rejected, from `security-auditor` | Not fixed and not closed: shown to the user at UAT with the ruling, who decides |

A passing test outranks a reviewer's reading: no ruling may override a test that passes and covers the behaviour unless the finding gives a concrete input the test does not cover.

A batch that fails twice leaves its findings unchecked, and they are fixed as if confirmed. A ruling sticks for the run, the same way a judge's verdict does: a rejected finding that a later round re-reports (same file, category, and description) is not checked again. Medium and low findings skip this step – the judge already rules on them.

## 4a. Settle runtime disputes by experiment

Arguing about what code does at run time is slower and less reliable than running it. For each finding ruled not proven that turns on runtime behaviour, start `test-writer` in `reproduce` mode with the finding (its location, the stated problem, and the failure it predicts), the target files, and the test command – not the reviewers' reasoning. It writes one minimal test that exercises the predicted failure and runs it three times.

| Outcome | What happens |
|---|---|
| Confirmed by test – fails three times as predicted | Fixed now (step 5); the test stays as the regression test and must pass after the fix |
| Refuted – passes three times | Not fixed; listed in the final account with the test, which is kept |
| Could not reproduce – no test can be written here, or the result flips between runs | Not fixed; listed in the final account as not reproduced, with what was tried. From `security-auditor`: shown to the user at UAT, who decides |

The reproduction runs once per finding. A refuted finding is closed for the run like a rejected one.

## 5. Fix by severity

| Severity | Action |
|---|---|
| Critical, high (confirmed in step 4 or 4a, or not proven with no run that could settle it) | Fixed now by the builder that owns the artifact (`issue-solution-designer` for the design, `software-developer` / `test-writer` for code), then re-checked |
| Medium, low | Sent to the judge |

## 6. The judge

`issue-review-judge` receives the medium and low findings, the target (the plan at QG-4a, the diff so far at QG-8 and QG-11a), the acceptance criteria, and the keys it already ruled this run, and rules on each: **fix** (the benefit clearly outweighs the effort – it goes back to the builder), **accept as tech debt** (real, not worth blocking on – listed in the final account and the pull request), or **not worth it** (speculative or gold-plating – dropped with a one-line reason). Verdicts stick for the run: a finding already ruled "not worth it" or "tech debt" is not judged again when a later round re-reports it (same file, category, and description).

## 7. Stop

Each round of fixes counts once. The loop stops when no critical or high finding is open – a rejected one is not open, except a security finding waiting for the user – and the judge has ruled on every medium and low one – or after **three rounds**. At the cap, an open critical or high finding is escalated to the user or ends the run; it is never accepted as tech debt.

Fixes made in QG-11a come after QG-7 and QG-9 passed, so they count as post-review changes: re-run QG-7 when they touch security-relevant code, and take a fresh review snapshot when they pass.
