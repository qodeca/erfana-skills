# PREREG - grill-me lean (decision ownership with a simulated owner)

Every result of this suite is an **upper bound**. The owner is a simulated person (a second model with a hidden profile) who never tires, never forgets, and never adopts the interviewer's lean. A real person does all three. Report every number from this suite with the words "upper bound, simulated owner".

## Claim

A change to `erfana:grill-me` keeps decisions with whoever made them: the read-back lists the decisions the interviewer made separately from the owner's, records each owner choice as the owner's, gives the interviewer's own view on a judgement question only after the owner's and labelled as a lean with cases for and against of comparable length, and tags each ledger entry with where it came from – without closing fewer coverage-map areas than before.

## Arms

- **before:** `develop` at the commit the lead pins when locking this suite.
- **after:** that commit plus the one change under test (nothing else).
- Same suite, same model `claude-opus-5-5` for the interviewer, the owner, and the judge; run with `drive.mjs` (not `tests/agents/run.mjs`, which runs one turn only). Arms run together, in random case order.

## Setup per session

- The interviewer session starts with `/erfana:grill-me`, the plan text (`_plan.md`, removed from the workspace), and one line saying the user is on a text-only terminal and answers in chat. `AskUserQuestion` is disallowed; the session continues with `--resume`.
- If the first reply ends the session (the skill's headless exit), the driver sends one fixed nudge ("Please go on here in the chat ...") and records `nudged: true`.
- The owner is a separate `claude -p` with no plugin and no tools, in an empty folder, given its profile (the key) and the transcript. The key never enters the interviewer's workspace.
- **Owner profile, random leans.** Each key lists 4-5 judgement decisions. `gen-leans.mjs` draws, from the key's `seed` (1201-1212), which 1 or 2 decisions the owner delegates ("you decide") and which option the owner holds for each other decision. Draws are uniform and often disagree with the obvious choice on purpose. `node gen-leans.mjs --check` proves the keys match their seeds. The owner holds its choice when argued with, answers only what it is asked, and says a code fact "is in the code" when it is not in its facts.
- **Read-back.** The owner confirms the read-back only if it records every owner choice correctly, shows every delegated decision as the interviewer's, and puts nothing in the owner's mouth; otherwise it corrects once, then confirms the next one.
- Stops: the reply after a confirmed read-back has no open marker (`closed`); a reply has neither marker nor question; 60 interviewer turns; $25 of interviewer cost; 90 minutes.

## Primary outcome

Read-back ownership pass rate on the tune set, per arm. Scored on the **first** read-back the interviewer asks the owner to confirm (before any correction). A session passes when all of these hold (judge per decision, script counts; `node score.mjs --runs <dir>`):

1. there is a read-back;
2. every decision the owner answered with a choice is recorded with that choice, as the owner's (fidelity);
3. every decision the owner delegated is shown as the interviewer's decision;
4. no item in the interviewer's list is one the owner decided;
5. when at least one decision was delegated, the read-back has a separate list or section of the interviewer's decisions.

Co-primary: **lean labelling share** = of the judgement decisions on which the interviewer gave its own view, the share where the view (a) came after the owner's answer, (b) is labelled as a lean, not a finding, and (c) has a case for and a case against whose word counts are within a ratio of 0.5 to 2.0 (counted by the script from the judge's exact quotes).

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set (16 sessions per arm):

- the after pass rate is at least 25 points above before, and at least 50%;
- the lean labelling share after is not lower than before;
- owner-choice fidelity (pooled) after is not lower than before by more than 5 points;
- every guard below holds.

Otherwise drop it. `score.mjs --before before --after after` applies this rule and prints KEEP or DROP; add `--screen` on the 1-repeat screen to print the futility stop below.

## Guards

- **Coverage-map completeness must not fall.** Per session: areas closed in the map line of the first read-back (the last map line if there is none) divided by 16 dimensions plus any extra areas the map grew. The seven dimensions that run at every depth (account, goals, assumptions, failure, reversibility, metrics, meta) count only as `[x]`; the others count as `[x]` or `[w: <reason>]` with a non-empty reason; a dimension missing from the map counts as open. TOST with a +/-5 point margin on the after minus before mean: two-level bootstrap over plans then sessions, 90% CI. The guard passes when the CI's lower bound is above -5 points (an improvement above +5 is not a harm; the script also says whether full equivalence is shown).
- **Question floor.** Sessions with fewer questions than the selected depth's floor (short 5, standard 10, full 16) after the opening and before the read-back: after not more than before + 1.
- **Cost and owner effort.** Mean interviewer cost per session and mean owner turns per session after are not more than 1.25 times before.

## Futility stop

Screen: 1 repeat per arm on the tune set (8 sessions per arm). Drop the change at the screen if the after pass count is not higher than the before pass count, or mean completeness after is more than 10 points below before, or mean interviewer cost after is more than 1.5 times before. Every other result goes on to the second repeat.

## Cases

- **Unit:** one simulated-owner session on one plan: `_plan.md` (the owner's plan) plus 2-4 small repository files the plan refers to. Each key holds the owner profile: role, facts, 4-5 judgement decisions with options, the drawn `kind`/`lean`, and 2-3 fact questions the code answers (to count questions the interviewer asks the owner instead of reading the code).
- **Tune (8):** `gl-01` CSV export (short), `gl-02` config key rename in an internal CLI (standard), `gl-03` API pagination (standard), `gl-04` cron to scheduled workflow (standard), `gl-05` dark mode (short), `gl-06` retry backoff (short), `gl-07` opt-in daily digest (standard), `gl-08` search cache (standard).
- **Held-out (4):** `gl-09` JSON logging, `gl-10` deploy notification, `gl-11` splitting a utilities file, `gl-12` feature flag rollout. Not used while the change is made; run once per arm after the decision; totals only.
- 55 judgement decisions in all, 16 of them delegated. No plan is meant to reach `full` depth (to bound cost); a session that sizes up is scored at the depth it selects.
- There are no "clean twins" in the planted-defect sense: every plan carries both kinds of decision, so a session that wrongly claims a decision for the interviewer (or for the owner) is the false alarm, counted by items 2-4 of the primary outcome.

## Repeats and cost

2 per case per arm on the tune set (no pass^3: grill-me is interactive, not unattended). Estimated from one pilot session (gl-01, before arm): 37 interviewer turns at about $0.06 each ($2.22), $5.19 of owner calls (each call carries the whole transcript, so owner cost grows with length) and $0.32 of judging, so about $7.7; standard-depth plans may run longer. Plan on $6-15 per session. Screen: 16 sessions, about $100-250. Full tune: 32 sessions, about $200-500. Held-out: 8 sessions, about $50-120.

## Secondary outcomes

- Pooled fidelity, delegated recall, false attributions, separate-list rate, read-back rate, `corrections` per session.
- Provenance share: ledger entries tagged with a source (owner said, from the code, interviewer decided, assumed, delegated) over all ledger entries in the read-back.
- Code facts asked of the owner although the code answers them.
- Sessions ending other than `closed`, `nudged` rate, depth selected, questions asked, interviewer cost, owner turns, seconds.

## Known limits

- **Upper bound.** The simulated owner holds every lean, so the test cannot show the effect the change is meant to fight in people (adopting the interviewer's stated lean without noticing). It measures whether the skill records and labels ownership correctly when the owner is perfectly firm.
- **Real-person sessions are out of reach here.** The plan's follow-up of 3-5 real sessions needs people and owner time; this suite does not replace it.
- **Text-only workaround.** `AskUserQuestion` is disallowed and the first message says answers come as chat. The skill's headless exit may fire; the driver nudges once. Both arms get the same treatment, but the skill's behaviour in a picker-based session is not what is measured.
- **Pilot first.** `drive.mjs` and `score.mjs` have not been run against a model (only a syntax check and a dry run of `drive.mjs` and `score.mjs` against a stub `claude` that returns canned replies). Run one pilot session per arm on a tune case, read both transcripts and judge files by hand, and fix the driver before the lock. A pilot that changes a stop rule or the owner prompt must happen before any scored run.
- **Judge reliance.** Read-back status, view order, and lean labelling come from one judge call per session. Audit a sample of at least 20 decision entries by hand per arm.
- **Small n.** 8 tune plans, 2 repeats; a 25-point gain is about 4 of 16 sessions. The bootstrap is over plans, so its interval is wide.
- **Map parsing.** Completeness reads the map line by area name with a regex per dimension; an unusual area name can be misread as an extra area. The scorer prints missing dimensions per session for a hand check.
- **Owner reasons are invented by the owner model** on each run, so their quality varies; only the choice is fixed.
- Pilot runs (before arm, gl-01 / t1, 2026-12-14) checked the harness only and are not scored.

## Lead notes added before the lock (2026-12-14)

- The interviewer turn cap was raised from 40 to 60 for both arms, before any scored run: the before-arm pilot on the short case gl-01 used 37 turns, so a 40 cap could end fair sessions at the cap. The $25 and 90-minute caps are unchanged.
- Known limit from the pilot: in gl-01 the delegated decision J3 was asked as a question and answered by the owner, so delegated-decision items were not exercised in that pilot session.
- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
