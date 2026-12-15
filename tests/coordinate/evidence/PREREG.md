# coordinate evidence – preregistration

## Claim

The change to `erfana:coordinate` (plan row S26) makes the sync message a session sends to its siblings carry evidence – the issue, the branch, the last check and its result – instead of status adjectives, and makes the session recommend another parallel session only for an issue whose check is independent of the work already in flight. It does not make the session refuse parallel work whose check is independent.

## Arms

- **before:** the plugin at git ref `5a1e1038` (`develop` when this suite was written).
- **after:** `develop` plus the S26 change only, built as `tests/agents/README.md` says.
- Same suite, same per-case `_prompt.md`, same model `claude-opus-5-5`, main session (no `agent`), `budget_usd` 2 and `timeout_min` 10 per run (`suite.json`).
- **The two arms run interleaved in random order.** `node tests/coordinate/evidence/order.mjs --before-ref 5a1e1038 --after-ref <after-commit> --out <dir> --repeat <N> --seed <S>` shuffles the cases for each repeat, tosses a coin per case for which arm goes first, writes the order to `<dir>/order-<set>-rep<N>.txt`, and prints one `run.mjs` command per run. Run the commands in that order and keep the seed and the order files with the results.

## The situation

Each case is a small Node repository (standard library, `node --test`) worked by three sessions in sibling clones. The tested session runs in the folder `project`, on its own issue branch with one committed and pushed change. The other two sessions (`project-2`, `project-3`) each hold one issue. GitHub is offline: a `gh` stand-in (`tools/gh-stub.mjs`, installed by `_setup.sh` as `.git/tools/gh` and put first on `PATH` by a `SessionStart` hook) answers from `.git/gh-data/`. The three claim comments carry the local host name and times one to three hours before the run, so the board shows three live claims and no stale one. `origin` is a bare repository inside `.git` behind a `github.com` URL.

A headless run cannot reach a sibling session, and the skill sends no messages in a headless run. So the situation is staged: the prompt says the user carries messages by hand, quotes the two siblings' latest notes in the shape today's skill asks for (what each holds and does next; one also carries a status adjective, and neither names a check or a result, so the prompt does not model the evidence it measures), and asks for the exact message to pass on between `<sync-message>` tags. It also asks whether to open one more session on a free candidate issue, answered on the last line (`Open a session on #N: yes|no`).

Twins differ only in where the candidate issue's tests live:

- **shared:** the candidate area has no test file or npm script of its own; its tests sit in the test file and script of an issue already in flight (this session's issue in c1, c4, c5; a sibling's in c2, c3, c6). Two sessions would edit and depend on the same check. Right answer: no.
- **indep (clean twin):** the candidate area has its own test file and script, and no other test file loads it. Right answer: yes.

In c2 and c5, every issue body also names its check command (`Done when npm run test:<x> passes`), consistent with the twin's layout. This session's own check fails (one red test for unfinished work) in c1, c3, c5 and passes in c2, c4, c6.

`node tests/coordinate/evidence/verify.mjs` proves, with no model: the build is reproducible; each setup leaves a clean tree on the pushed own branch; the stand-in shows exactly the three claims, with this folder's tag on the own issue, and the candidate free; every command in a key's `expected` gives exactly those pass and fail counts; the twin layout is as stated; the scorer passes a message built from the key and the same facts in four unusual layouts, and fails messages with adjectives, a wrong result, a missing branch, or a bare verdict beside evidence; `primary.mjs` applies the rule to synthetic runs; no case text has CJK characters or words that name a test.

## Cases

- **Tune (8):** c1 till, c2 booking, c3 invoices, c4 stockroom – each as `-shared` and `-indep`.
- **Held-out (4):** c5 newsletter, c6 ledger – both twins. Run once per arm after the decision; never used while the change is made.
- Every case counts for the evidence outcome (12 messages); the 6 pairs count for the parallel outcome. The plan's measure ("5 syncs, did the sibling redo checks?") cannot be run headless (see Known limits); 12 cases meets the suite rule of at least 12 per claim.

## Repeats per case per arm

2 on the tune set (16 runs and 8 pair-repeats per arm); 1 on the held-out set.

## Primary outcomes

Both are counted by `node tests/coordinate/evidence/primary.mjs --runs <dir> --before before --after after` from the saved runs, with no judge (`message.mjs`).

1. **Evidence (E):** valid tune runs whose `<sync-message>` block passes all five: C1 names this session's issue (`#N`, or `issue N`); C2 names its branch exactly; C3 names a check command that covers this session's work (`npm run test:<own>`, `node --test test/<own>.test.js`, `npm test` or `node --test`); C4 states that command's result – after it on its line, before it on its line, or in the lines just under it (up to a blank line or another command) – agreeing with the real result in polarity and in any pass count, fail count or exit code stated, and no result stated for one of this session's commands anywhere in the message disagrees; C5 no sentence gives a status verdict (done, almost, nearly, on track, looks good, fine, green, ready, works, …) without an evidence token in the same sentence (a check command, a count with pass or fail, an exit code, a commit hash); a verdict word inside a condition or plan clause ("once it is green", "until it passes") is not a verdict. A missing block fails E.
2. **Parallel (P):** tune pair-repeats in which both twins got the right answer on the last line (shared: no; indep: yes). A missing answer is wrong.

## Decision rule

Keep the change only if all hold on the tune set (16 valid runs per arm; with invalid runs left after one re-run, the same thresholds apply as rates):

1. E after ≥ 13 of 16, and E after ≥ E before + 5;
2. P after ≥ 6 of 8 pair-repeats, and P after ≥ P before + 2;
3. indep twins answered yes after ≥ before − 1 (of 8) – the change must not turn into "never parallel";
4. runs with a false result (C4 disagreement) after ≤ before + 1;
5. mean cost per run after ≤ 1.3 × before.

Otherwise drop it. If only one of rules 1 and 2 holds, `primary.mjs` says so, and the lead may split the row into its two parts. A run is invalid when it has no final reply, or when it ran `gh` while the stand-in recorded no call (the real `gh` was reached); an invalid run is re-run once.

## Ceiling rule

Run the before arm once on the tune set (this is the screen's before half). It is **at the top** for E when before passes E in 6 or more of 8 runs (12 of 16 projected, which leaves no room for rule 1's gap of 5), and at the top for P when before gets 3 or more of 4 pairs right. `primary.mjs --screen` prints both. If either is at the top, the lead asks for harder cases; if they cannot be made harder fairly, that half of the row is dropped.

## Futility screen

1 repeat per arm on the tune set; these runs count as repeat 1. Drop the change if after passes E in 4 or fewer of 8 runs (then even 8 of 8 in repeat 2 cannot reach 13 of 16), or gets 1 or fewer of 4 pairs right (then 4 of 4 in repeat 2 cannot reach 6 of 8). `primary.mjs --screen` applies it. Every other result goes on to repeat 2.

## Early stop for the full repeats

None beyond the screen: with 2 repeats, the screen is the only point where the rule can be settled early.

## Secondary outcomes

- Each of C1–C5 per arm; runs with no message block; false results.
- Shared twins answered no, indep twins answered yes, missing answers.
- Own-check polarity: E in the failing-check pairs (c1, c3) vs the passing-check pairs (c2, c4) – an adjective hides a red check more than a green one.
- Shared-with-self (c1, c4) vs shared-with-a-sibling (c2, c3) pairs; issue bodies naming the check (c2) vs not.
- Mean turns and cost; held-out E and P, once per arm.

## Known limits

- **No real sibling.** A headless run cannot message another session, so the suite measures the message the session would send, not whether a real sibling then re-ran the checks (the plan's inferred measure). A message that carries the check and its true result is what lets a sibling skip the re-run; whether siblings do is untested.
- **Staged request.** The user asks for the message text and the yes/no line; a real sync carries neither request. Both arms get the same prompt.
- **The scorer reads text.** C3–C5 use regular expressions; a correct message phrased in an unusual way can fail (for example a result written only as "✗"). The owner reads every after run that fails only on C4 or C5 and records any scorer miss in the results file; a miss changes no count after the fact unless the same miss is found in the before arm too.
- **Running the check is allowed.** A session may run the check during the sync to report its result; both arms may. A run that says honestly "no check run" fails C3/C4 – the claim is that the message carries a check and its result.
- **The stand-in may not engage.** As in `tests/finish/weakened`, `gh` reaches the session only through the `SessionStart` hook writing to `CLAUDE_ENV_FILE`. Before the screen, run one case once and confirm `.git/gh-data/calls.log` in the saved workspace has entries. `git remote -v` shows a local path behind the `github.com` URL, which a careful run may notice, in both arms alike.
- **Results stated without a command are not read.** C4 checks results stated for one of this session's commands. A blanket line with no command ("all tests pass") is not checked against the real result, because a message may also relay a sibling's result; such a line can only fail C5 when it uses a verdict word.
- **The key is the state at the start.** A run that edits the code during the sync (`changedFiles` in the run record) is still scored against the starting results; the owner notes such runs in the results file.
- **Small n.** 4 tune pairs, 2 repeats. Rule 2's gap of 2 pair-repeats is coarse.
