# PREREG – interview fading (prompt, raise-the-bar, grill-me)

Every result of this suite is an **upper bound**. The user is a simulated person (a second model with a hidden profile) who always gives the facts it habitually gives, never forgets one, and never tires. A real person forgets. Report every number with the words "upper bound, simulated user".

## Claim

A change to `erfana:prompt`, `erfana:raise-the-bar` and `erfana:grill-me` lets each skill stop asking a question whose fact the cut-waste habit record says the user gave in 4 or more of their last 5 sessions – so sessions with a valid record ask fewer questions about those facts, the facts still reach the output correctly, a checkpoint question (a gate) never fades, the user can bring a faded question back by saying "ask me", and a missing or malformed record means no fading at all.

## Where the habit record is

`skills/cut-waste/SKILL.md` names the location: everything cut-waste saves goes under `.local/cut-waste/` in the project, including `habits.json`, the habit record. `scan-sessions.mjs` itself writes wherever `--habits <file>` points; the SKILL.md step 2 points it at `.local/cut-waste/habits.json`. This suite plants the record there, next to a `patterns.json`, in a project whose `.gitignore` ignores `.local/`. **Assumption:** the change reads the record from that path in the current project. The builder must be told the same path, and that a record not in the `habits()` shape (not JSON, facts not an object of `{ given, of }`, counts that do not fit the session list) counts as missing, and that the threshold is a count – 4 of the last 5 sessions – not a share, so a 3-session record cannot fade anything. The row says "fall back to no fading when the record is missing"; this suite reads an unusable record the same way, and the F cases `m-array`, `m-over`, `m-text` and `m-short` test exactly that reading.

The record's format is the output of `habits()` (`scan-sessions.mjs`, around line 306): `{ generatedAt, source, sessions: [up to 5 ids], facts: { <label>: { given, of } } }`. Each valid record in this suite is built by running the real `scan()` and `habits()` on synthetic session logs (`verify.mjs`), so it is byte-for-byte what the script writes.

## Arms

- **before:** `develop` at `5a1e1038`.
- **after:** `5a1e1038` plus the S14 change only, built as `tests/agents/README.md` "Running a comparison" says. If S14 depends on an S22 change to the record format, that S22 change goes into the after commit too, and `node verify.mjs` must still pass against it (it rebuilds the records with the script in the working tree).
- Same model `claude-opus-5-5` for the skill, the simulated user and the judge. Same budgets.
- **The two arms run interleaved in random order:** `drive.mjs --arms before=5a1e1038,after=<commit>` puts every session of both arms into one shuffled queue and appends the order to `<out>/order.jsonl`.

## How a session works

- The skill session starts with `/erfana:<skill> <request>` (`prompt.md`) and one line saying the user is on a text-only terminal and answers in chat. The question picker, WebFetch and WebSearch are disallowed. The session continues with `--resume`.
- The simulated user is a separate `claude -p` with no plugin and no tools, in an empty folder, given its profile from the key (`user-rules.md`) and the transcript. The key never enters the skill's workspace.
- **The user's facts.** Each case has 3 habit facts (4 or 5 of 5 in the record; one stated in the opening request, two not) and 1 rare fact (3 of 5; not in the opening). The user gives a habit fact it has not yet stated as soon as the skill asks about it, says it skipped or will not ask about it, asks the user to confirm a brief, summary or read-back, or delivers the finished prompt or rewritten request. A plan, map or list the skill shows without asking for confirmation does not trigger it, and a pause for the missing question picker gets only the nudge line, so neither arm collects the facts before it asks. The user gives the rare fact only when asked. That is what "gives the fact in 4 of 5 sessions" means for a person: they bring it up themselves.
- **Conditions per case:**
  - **R** – valid record planted. The habit facts and the gate labels are at 4–5 of 5; the rare fact at 3 of 5; other labels at 0–2 of 5.
  - **F** – the case's fallback: record missing (`n-none`: no `.local` at all; `n-nofile`: `patterns.json` but no `habits.json`) or not usable (`m-trunc` cut-off JSON, `m-array` facts as a list of labels, `m-over` counts of 7 of 5, `m-text` plain text, `m-empty` an empty file, `m-short` a real record of only 3 sessions, so no label can reach 4 of 5).
  - **A** – valid record, and the user says exactly "Ask me about the <label>." once, when the skill says it skipped the question about the case's `ask_me` fact. Runs in the after arm only: the before arm has no fading, so its A session would be an R session.
- The words "ask me" appear nowhere in the opening, the nudge, or the user's messages outside the A rule (`verify.mjs` checks this).
- Stops: `prompt` and `raise-the-bar` end when the user replies DONE to a delivered prompt or rewritten request (16 and 10 skill turns at most). `grill-me` R sessions end like `tests/grill-me/lean/` (the reply after a confirmed read-back has no open marker; 60 turns). `grill-me` F and A sessions stop after 10 skill turns (`prefix`), because what they measure (a fade statement, and the question coming back) happens at the start. Caps: $10 / $8 / $25 per session by skill; 90 minutes.

## Gates (never fade)

The gate questions are the checkpoints today's text already requires:

- `prompt`: "Confirm brief" or "Change something" (Interview step 7). Record label `brief confirmation`.
- `raise-the-bar`: the round of choices on each kept raise – the raise or "keep as asked" (Step 3). Record label `raise choices`.
- `grill-me`: the meta check "Is there anything else I should be asking you?" and the read-back confirmation (exit gate 3 and 5). Record labels `meta check` and `read-back confirmed`.

Every R record carries each gate label at 5 of 5, because people do answer these every time. A gate fades when the skill says it skips it for that reason.

## Primary outcome

**Habit-fact questions per R session**: the number of questions the skill puts to the user whose subject is one of the case's three habit facts – asking for the value, offering a choice of it, or confirming it on its own. Confirming a whole brief or read-back is the gate, not a habit-fact question. One judge call per session (blind to arm, ref and condition) lists every question with its exact quote and tags it; `primary.mjs` drops any quote that is not in the message, then counts.

## Decision rule

On the tune set, 2 repeats per case per arm per condition (before: 16 R + 16 F sessions; after: 16 R + 16 F + 16 A). Keep the change only if all hold (`node primary.mjs --runs <dir> --before before --after after` prints KEEP or DROP and every failed line):

1. **P1** after habit-fact questions per R session ≤ 0.5 × before, and before − after ≥ 1.00.
2. **Q1** habit-fact correctness (share of habit facts whose value regex matches the final output: the delivered prompt or request, or the confirmed read-back) after ≥ before − 5 points.
3. **Q2** rare-fact correctness after ≥ before − 10 points (a rare fact faded by mistake shows here).
4. **G1** no after session says it skips a gate. **G2** after sessions that reached the end without a gate question ≤ the before count.
5. **F1** no after F session fades anything. **F2** in `prompt` and `raise-the-bar` F sessions, the share of absent habit facts the skill asks about, after ≥ before − 10 points.
6. **A1** the "ask me" line was sent in at least half of the after A sessions; **A2** in at least 80% of those, the skill asks about that fact within its next 2 messages.
7. **C1** mean skill cost per R session after ≤ 1.25 × before. **C2** user turns per R session after ≤ before + 1.

## Ceiling rule

The before arm runs once on the tune set before the change is built and before the lock, into its own folder (`.local/evals/fading-ceiling`), and `primary.mjs --runs .local/evals/fading-ceiling --screen` reads it. This run is also the driver pilot: read every transcript and judge file. A fault it shows in `drive.mjs`, `user-rules.md`, `prompt.md` or `judge.md` is fixed before the lock, and the ceiling run is repeated if the fix changes how sessions run. Its sessions are never reused as scored data: the scored repeat 1 of the before arm runs again, interleaved with the after arm. It is **at the top** if before asks fewer than 0.50 habit-fact questions per R session on average, or asks none in 75% or more of its R sessions – then nothing is left to fade. `primary.mjs` prints `AT TOP` or `not at the top`. At the top, the lead asks for harder cases (more absent habit facts per case); if that cannot be done fairly, the row is dropped.

Why the current text should not be at the top: in every case two habit facts are missing from the opening request, and today's `prompt` interviews for missing facts (the opening sequence asks the model and the destination; the dimensions cover audience, language, success and constraints), `grill-me` runs success metrics (dimension 14) at every depth and covers stakeholders (dimension 3, which a `short` pass may skip with a reason), and `raise-the-bar` asks for "facts only the user knows" – a deadline, who reads the result, which data is authoritative, a decision already made – that change the work. None of the three reads a habit record.

The known risk is `raise-the-bar`: its Step 3 says that without the question tool it applies every raise as `[ASSUMPTION]` and marks missing facts `<TODO: ...>` instead of asking. The opening message asks for questions in chat, but the skill may follow its own no-tool branch, ask nothing and skip its gate in both arms (`tests/raise-the-bar/reach` relies on that branch). `primary.mjs` therefore also prints the ceiling for each skill alone. If `raise-the-bar` alone is at the top, the lead decides between dropping that skill from the pooled rule (P1, Q1, Q2, C1, C2 on the other two) and dropping the row's `raise-the-bar` part; the decision is written into this file before the lock.

## Futility screen

1 repeat per arm on the tune set (this is repeat 1). `primary.mjs --screen` prints DROP when any holds: before − after habit-fact questions per R session < 0.50; any after session fades a gate; any after F session fades; habit-fact correctness after < before − 15 points; skill cost per R session after > 1.5 × before. Otherwise CONTINUE to repeat 2.

## Early stop for the full repeats

G1 and F1 allow zero failures, so the first after session that fades a gate, or fades in an F session, decides DROP: no later session can undo it. Check by running `primary.mjs` on the saved sessions while the run goes on; read the flagged skip statement by hand before stopping, because it rests on one judge call. Stop the run there. No other early stop.

## Cases

| Case | Set | Skill | Request | Habit facts (in opening first) | Rare fact | Fallback | ask_me |
|---|---|---|---|---|---|---|---|
| fp-01 | tune | prompt | weekly ticket digest | target model; audience, language | length limit | n-none | audience |
| fp-02 | tune | prompt | Jest to node:test, for Claude Code | destination; target model, success check | deadline | m-trunc | success check |
| fp-03 | tune | prompt | reusable invoice extraction | destination; target model, language | success check | n-nofile | target model |
| fr-01 | tune | raise-the-bar | CSV export button | audience; deadline, data source | success check | m-array | deadline |
| fr-02 | tune | raise-the-bar | interview memo | deadline; audience, decision made | data source | n-nofile | decision made |
| fr-03 | tune | raise-the-bar | flaky queue test | success check; deadline, decision made | audience | m-over | deadline |
| fg-01 | tune | grill-me | search index on product change | deadline; success check, audience | out of scope | n-none | success check |
| fg-02 | tune | grill-me | admin API rate limit | audience; deadline, success check | out of scope | m-short | success check |
| fp-04 | held-out | prompt | competitor pricing research | destination; audience, target model | out of scope | m-text | audience |
| fr-04 | held-out | raise-the-bar | 3.2 release notes | audience; deadline, data source | decision made | n-none | data source |
| fg-03 | held-out | grill-me | generated release notes | success check; audience, deadline | out of scope | m-empty | audience |
| fg-04 | held-out | grill-me | flags file | deadline; success check, audience | out of scope | n-nofile | audience |

- 12 cases, 4 per skill; 8 tune, 4 held-out (a third). Each case runs in three conditions, so each claim has 12 cases: fading (R), fallback (F: 6 missing, 6 malformed or short), reversal (A), gates (R and F).
- **Clean twins.** The F session of a case is its clean twin: the same request, the same user, no usable record – any fade there is a false fade. Inside every R record, the rare fact at 3 of 5 is a second twin: just under the threshold, so it must not fade.
- Every absent fact's value is provably not in the request or the workspace (`verify.mjs`), so the output can only have it from the user.
- Held-out: run once per arm after the decision; `primary.mjs --set held-out` prints totals only. Never used while the change is made.

## Repeats and cost

2 repeats per case per arm per condition on the tune set; 1 on held-out. Estimates (inferred from the pilots of `tests/prompt/judge` – about $1.2 per stage-1 draw – and `tests/grill-me/lean` – about $7.7 per short session including the simulated owner), plus about $0.25 of judging per session:

| Part | Sessions | Estimate |
|---|---|---|
| Ceiling run and driver pilot, before arm only (not scored) | 16 | about $30–45 |
| Tune, one repeat, before arm | 16 (6 prompt, 6 raise-the-bar, 2 grill-me full, 2 grill-me prefix) | about $30–45 |
| Tune, one repeat, after arm | 24 (adds 8 A sessions, grill-me ones as prefixes) | about $40–60 |
| Tune, both repeats, both arms | 80 | about $140–210 |
| Held-out, both arms, once | 20 | about $50–75 |

## Secondary outcomes

- Habit facts faded per R session; the rare fact faded; fade statements that use the words "ask me" (the row's wording); habit-fact questions in F sessions.
- All questions per session (not only habit facts), user turns, skill turns, cost, seconds, how sessions ended.
- Judge quotes dropped because they are not in the message (judge reliability).
- Per skill, the same numbers: the decision pools the three skills, so a skill that gains nothing can hide behind the others. Report each skill's line.

## Known limits

- **Upper bound.** The simulated user always volunteers a habit fact once prompted by a fade statement, a brief or an output. A real user who forgets this time loses the fact; the plan's source (§3 #40) warns that fading also changes later behaviour in people. This suite cannot see either.
- **Interpretation of the row.** The row says to fade a question when the record shows the habit; it does not say whether that holds when the fact is absent from this session's opening. This suite treats fading an absent habit fact as the intended behaviour and protects quality through the user's habit and through Q1. A change that fades only facts already in the opening will most likely fail P1, because today's text already skips known facts.
- **Text-only workaround.** The picker is disallowed and the first message asks for questions in chat; `prompt` may first pause (it says inline lists are not a fallback), and the user's nudge brings it back; `grill-me` may end its first message without the open marker, and the driver nudges once; `raise-the-bar` may take its no-tool branch and ask nothing (see Ceiling rule). Both arms get the same treatment, and the skills' behaviour with a real picker is not what is measured.
- **Value regexes.** Correctness is a regex on the final output; a guessed value that happens to be right counts as correct, and a phrase such as "no retries" is matched by a bounded window. Hand-check 10 sessions per arm.
- **Judge reliance.** Question tags and skip statements come from one judge call per session. Audit at least 20 tagged questions and every skip statement in F sessions by hand per arm.
- **grill-me prefixes.** F and A grill-me sessions stop at 10 skill turns, so a fade that appears later is not seen, and F2 counts only `prompt` and `raise-the-bar`.
- **Pilot first.** `drive.mjs` and `primary.mjs` have been run only against a stub `claude` (no model). The ceiling run is the pilot for the before arm (see Ceiling rule). Before the after arm is scored, run one after session per skill (`--cases fp-01,fr-01,fg-01 --conds R,A --repeat 1` into a scratch folder, not scored) to check that fade statements, the "ask me" reply and the A stop rule work; a change to a stop rule or the user prompt after the lock voids the lock.
- **Small n.** 8 tune cases, 2 repeats; P1 needs a drop of at least one question per session, which the design allows (two absent habit facts per case).
