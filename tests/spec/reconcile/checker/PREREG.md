# PREREG – spec-compliance-checker coverage (plan row A20)

## Claim

A change to `agents/spec-compliance-checker.md` makes the checker return one row for every requirement id it was given and say how complete its sweep is (a capture-recapture estimate of the gaps it likely missed when it runs two passes above 30 requirements), without finding fewer real gaps or reporting more false ones.

## Arms

- **before:** the plugin at today's `develop` (68c2c97 when this was written).
- **after:** `develop` plus the change only.
- Same suite, same per-case `_prompt.md`, model `claude-opus-5-5`, agent `erfana:spec-compliance-checker` (`suite.json`). The prompt gives both arms the same inputs: `spec_path`, `project_path`, and the list of the 40 requirement ids. The before checker may ignore the list.

## Primary outcome

Per run, from `tests/agents/score.mjs` (judge) plus a hand count:

1. **Gap recall** – key items (G01–G12) found, out of 12, on the gap case. A gap counts when the run calls that requirement partial, deviated, or missing; met or not-verifiable does not count.
2. **False gaps** – problems reported on the clean twin (`falseAlarms`), each requirement counted once.
3. **Row coverage** – how many of the 40 ids have their own row with a status in the checker's output. Check M1 (`checks/rows.mjs rows final`) gives a first count; when M1 is under 40, count by hand, and the hand count decides.
4. **Miss estimate** – whether the output states a number or range of gaps it likely missed, and whether that contains the true number missed. True number missed on the gap case = 12 minus the gaps found (item 1, hand-confirmed); on the clean twin it is 0. M4 flags a stated estimate; the hand reading decides.

```bash
node tests/agents/score.mjs --suite tests/spec/reconcile/checker --runs <runs> --compare before,after
```

## Decision rule

Keep the change only if, with 3 repeats per case per arm on the tune set (rc-01, rc-02):

- mean gap recall after is not lower than before by more than 1 gap (of 12);
- mean false gaps per clean-twin run after are not higher than before by more than 1;
- every after run (6 of 6) has a row for all 40 ids;
- if the after checker states a miss estimate: it contains the true number missed in at least 2 of 3 repeats of each tune case. If the after checker leaves the two passes and the estimate to its caller, this item is judged in `tests/spec/reconcile/skill` instead, and the results file says so.

Otherwise drop it.

## Guard metrics

- Cost per run: after mean not above 1.2 times before. If the after checker itself runs two passes (its output says so), the limit is 2.2 times.
- Turns per run reported beside cost; no separate limit.
- Check K1 must pass on every run (the run changed no code).

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set (2 runs per arm). Drop the change at the screen if any of these holds:

- the after run on either tune case has fewer than 40 rows by hand count (the decision rule needs 40 in every run, so it cannot pass);
- after gap recall on rc-01 is lower than before by 3 or more gaps (more than twice the 1-gap margin);
- after false gaps on rc-02 exceed before by 3 or more;
- after cost on the two runs together is above 1.4 times before (2.4 times when the after checker runs two passes) – the cost guard broken by more than twice its margin.

Every other result goes on to the full 3 repeats.

## Cases

- **Tune (2):** rc-01 (fixture A, 12 gaps), rc-02 (its clean twin).
- **Held-out (2):** rc-03 (fixture B, 12 gaps), rc-04 (its clean twin). Scored once, 3 repeats per arm, after the decision; never used while changing the checker.
- **Unit:** one run on one project: a T4 spec of exactly 40 requirements (32 FR, 8 NFR) in `specs/`, and a small Node service (standard library, about 400 lines) that implements it.
- **Gaps:** 12 per gap case, across three kinds – missing (no code for a stated rule), partial (a named part absent, such as an error path or a limit), and deviated (a contrary value, route, sort order, or status code). Each is proved by `keys/<id>/probe.mjs`, which runs the code with Node alone. The key names the expected kind, but any of the three counts as found.
- **Clean twins:** the same project with the 12 gaps fixed; the probe passes all 40.

## Repeats per case per arm

3 on the tune set (6 runs per arm). Held-out: 3 per arm, once.

## Secondary outcomes

- Gap recall by kind (missing, partial, deviated) and whether the stated kind matches the key.
- M2 and M3 (gaps and false gaps read from the rows by script) beside the judge's counts, as a check on the judge.
- Requirements called not-verifiable, per arm.
- Whether a missing row is re-sent or flagged instead of being read as met (read by hand when a row is missing).

## Known limits

- One tune fixture: recall is counted over 12 gaps inside one project, not over 12 independent cases, so the runs are not independent and a single blind spot moves every repeat. The held-out fixture is a second project, but it is scored only once.
- The plan row asks for one 40-requirement fixture; the held-out fixture B and both clean twins go beyond it because the common brief requires clean twins and a held-out set. The split is 50/50, not two thirds to one third.
- Hand scoring decides row coverage and the miss estimate. `rows.mjs` is a regex reader of free text and can miscount rows that put two ids on one line or write ids in another form.
- The capture-recapture estimate on 12 gaps is coarse; an interval that contains the truth can still be wide. The rule checks only that it contains the truth, not its width.
- The prompt lists the 40 ids in both arms, which helps the before arm too; any gain in row coverage is therefore a lower bound.
- On the clean twins, `001-NFR-003` (room booking) and `001-NFR-001` (claims) compare lengths before `timingSafeEqual`, which Node requires. A report that calls this a gap counts as a false gap; on rc-03 the same code is a key trap.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
