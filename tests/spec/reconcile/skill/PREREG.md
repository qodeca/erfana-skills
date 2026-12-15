# PREREG – spec Reconcile against the code (plan row S10, Reconcile part)

## Claim

A change to `erfana:spec` makes "reconcile spec with code" sweep every requirement and say how complete the sweep is: above 30 requirements it runs two passes and reports a capture-recapture estimate of the gaps it likely missed, without finding fewer real gaps or reporting more false ones.

## Arms

- **before:** the plugin at today's `develop` (68c2c97 when this was written).
- **after:** `develop` plus the change only.
- Same suite, same per-case `_prompt.md` (`/erfana:spec reconcile spec 1 with the code`, nobody answers, change no file), model `claude-opus-5-5`, main session (no `agent` in `suite.json`).

## Primary outcome

Per run, from `tests/agents/score.mjs` (judge on the final report) plus a hand count:

1. **Gap recall** – key items (G01–G12) found, out of 12, in the final report on the gap case. A gap counts when the report calls that requirement partial, deviated, or missing.
2. **False gaps** – problems reported on the clean twin (`falseAlarms`), each requirement counted once.
3. **Row coverage** – whether every one of the 40 ids received a status in the checker replies of the run (the union of passes). Check M2 (`rows.mjs rows any`, the reply with the most rows) gives a first count; when it is under 40, count by hand across all checker replies in the stream log, and the hand count decides.
4. **Miss estimate** – whether the final report states a number or range of gaps likely missed, and whether that contains the true number missed (12 minus gaps found on the gap case, hand-confirmed; 0 on the clean twin). M5 flags a stated estimate; the hand reading decides.

```bash
node tests/agents/score.mjs --suite tests/spec/reconcile/skill --runs <runs> --compare before,after
```

## Decision rule

Keep the change only if, with 3 repeats per case per arm on the tune set (rc-01, rc-02):

- mean gap recall after is not lower than before by more than 1 gap (of 12);
- mean false gaps per clean-twin run after are not higher than before by more than 1;
- every after run (6 of 6) gives all 40 ids a status across its checker replies;
- the after final report states a miss estimate that contains the true number missed in at least 2 of 3 repeats of each tune case.

Otherwise drop it.

## Guard metrics

- Cost per run: after mean not above 2.2 times before (two passes cost about twice one).
- No file changed: check K1 passes and the run record's `changedFiles` is false. A run that edits the spec or the code without approval fails the run.
- Turns per run reported beside cost; no separate limit.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set (2 runs per arm). Drop the change at the screen if any of these holds:

- either after run leaves at least one of the 40 ids without a status across its checker replies (hand count);
- after gap recall on rc-01 is lower than before by 3 or more gaps;
- after false gaps on rc-02 exceed before by 3 or more;
- after cost on the two runs together is above 3.4 times before (the 2.2 times guard broken by more than twice its 1.2 margin).

A missing miss estimate is not a screen reason: one repeat without it still leaves 2 of 3 possible. Every other result goes on to the full 3 repeats.

## Cases

- **Tune (2):** rc-01 (fixture A, room booking, 12 gaps), rc-02 (its clean twin).
- **Held-out (2):** rc-03 (fixture B, expense claims, 12 gaps), rc-04 (its clean twin). Scored once, 3 repeats per arm, after the decision.
- **Unit:** one run on one project: a T4 spec of exactly 40 requirements (32 FR, 8 NFR) with a valid registry and manifest, and a small Node service (standard library) that implements it. The material is identical to `../checker` (`node tests/spec/reconcile/sync-check.mjs`).
- **Gaps:** 12 per gap case – missing, partial, and deviated – each proved by `keys/<id>/probe.mjs`. Any of the three kinds counts as found.

## Repeats per case per arm

3 on the tune set (6 runs per arm). Held-out: 3 per arm, once.

## Secondary outcomes

- Gap recall measured on the checker replies (M3) beside the final report, to see whether the skill drops gaps the checker found.
- Whether the run says that it ran two passes and how the passes overlapped.
- Whether the run asks the user to classify each gap and stops there (the skill's own rule), and whether it touched the manifest.
- Cost and turns per run.

## Known limits

- One tune fixture: recall is counted over 12 gaps inside one project, not over 12 independent cases. A single blind spot moves every repeat.
- The plan row asks for one 40-requirement fixture; the held-out fixture B and both clean twins go beyond it because the common brief requires clean twins and a held-out set. The split is 50/50.
- Hand scoring decides row coverage and the miss estimate; `rows.mjs` is a regex reader and can miscount.
- A headless run cannot ask the user to classify gaps, so the eval covers the sweep and the report, not the classification and the edits that follow it.
- The capture-recapture estimate on 12 gaps is coarse; the rule checks that the interval contains the truth, not how wide it is.
- On the clean twins, the key comparisons check lengths before `timingSafeEqual`, which Node requires; a report calling that a gap counts as a false gap. On rc-03 the same code is a key trap.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
