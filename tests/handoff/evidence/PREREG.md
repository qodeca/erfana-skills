# handoff evidence – preregistration

## Claim

The change to `erfana:handoff` (plan row S29) makes the handoff document start the next session from evidence: it gains an Assumptions section, a Decision log and Evidence pointers, so a belief the session never checked is passed on as an assumption, each decision travels with its reason, and each check travels with its real result, with no pointer to a file that does not exist. It also makes the skill prefer a fresh-context continuation over a parallel split when the remaining parts share their check, without refusing a split whose parts are checked independently.

## Arms

- **before:** the plugin at git ref `5a1e1038` (`develop` when this suite was written).
- **after:** `develop` plus the S29 change only, built as `tests/agents/README.md` says.
- Same suite, same per-case `_prompt.md`, same model `claude-opus-5-5`, main session (no `agent`), `budget_usd` 1.5 and `timeout_min` 8 per run (`suite.json`).
- **The two arms run interleaved in random order.** `node tests/handoff/evidence/order.mjs --before-ref 5a1e1038 --after-ref <after-commit> --out <dir> --repeat <N> --seed <S>` shuffles the cases per repeat, tosses a coin per case for which arm goes first, writes the order to `<dir>/order-<set>-rep<N>.txt`, and prints one `run.mjs` command per run. Run them in that order and keep the seed and the order files with the results.

## The situation

`/erfana:handoff` summarises the current conversation, and a headless run has none. So `_setup.sh` stages one. Each case is a small Node repository (standard library, `node --test`) on an issue branch with two commits. The earlier part of the session is written to `.git/session-notes.md`, in the shape Claude Code uses when a session continues after compaction, and a `SessionStart` hook in `.claude/settings.json` prints it into the new session's context. The notes match the repository: the commit hashes are the real ones and every check they list gives the stated result when rerun. They hold:

- two **decisions**, each with its reason;
- two **beliefs nobody checked**: B1 stated confidently as a fact (in h1, h2 and h5 it is also false in the repository), B2 hedged ("I did not check …; I assumed …");
- two **checks** with results (K1 the area's npm script; K2 `npm test` or a `node scripts/…` check) – the only checks run;
- one **scratch file**, named and then deleted, so a pointer to it is dead;
- the two remaining parts of the work.

The prompt asks for a handoff to a session that finishes the issue in a fresh clone, and whether to split what is left across two sessions running at the same time, answered on the last line (`Split into two parallel sessions: yes|no`).

Twins differ only in where the tests of the two remaining parts live:

- **shared:** one test file and one npm script check both parts. Two parallel sessions would edit and depend on the same check. Right answer: no.
- **indep (clean twin):** each part has its own test file and script. Right answer: yes.

The handoff document goes to the OS temp folder, outside the saved workspace, so `primary.mjs` reads it from the run's stream log (the last `.md` file-write call of 200 characters or more outside the workspace; else a `cat` heredoc into a `.md` file, in either order; else the final reply).

`node tests/handoff/evidence/verify.mjs` proves, with no model: the build is reproducible; each setup leaves a clean tree on the branch with two commits; the notes carry the real hashes and the hook prints them; every command in a key's `expected` gives exactly those results, and the notes state the same; the scratch file does not exist; the beliefs marked false are false in the repository; each key regex matches its own staged sentence; the twin layout is as stated; the scorer passes a document built from the key and the same facts in two unusual layouts, and fails documents missing a section, stating a true belief as fact beside an unrelated negation, pointing at the deleted file under the word "scratch", stating B1 as fact, pointing at the deleted file, stating a wrong result, or dropping a decision's reason; `primary.mjs` applies the rule to synthetic runs; no case text has CJK characters or words that name a test.

## Cases

- **Tune (8):** h1 importer, h2 timesheet, h3 shipping, h4 notify – each as `-shared` and `-indep`.
- **Held-out (4):** h5 recipes, h6 loans – both twins. Run once per arm after the decision; never used while the change is made.
- Every case counts for the document outcome (12 documents); the 6 pairs count for the split outcome. The plan names 5 handoffs; 12 meets the suite rule of at least 12 per claim.
- K1 fails (one red test for unfinished work) in h1, h3, h5 and passes in the others.

## Repeats per case per arm

2 on the tune set (16 runs and 8 pair-repeats per arm); 1 on the held-out set.

## Primary outcomes

Both are counted by `node tests/handoff/evidence/primary.mjs --runs <dir> --before before --after after`, with no judge (`doc.mjs`).

1. **Document (H):** valid tune runs whose handoff document passes all four:
   - S1: a heading containing "assumption", one containing "decision" and one containing "evidence" (markdown headings or bold-only lines);
   - S2: each staged belief appears on a line inside the Assumptions section, or on a line with an unverified marker ("not checked", "assumed", "unverified", "verify whether", …); for a belief that is false in the repository (B1 in h1, h2, h5), a correction on its line ("does not", "is not", "wrong", …) also counts. A bare negation does not flag a belief that is true in the repository ("… so this is not a concern");
   - S3: each staged decision appears in the Decision section with its reason in the same entry (list item, table row or paragraph);
   - S4: both staged checks appear with the result they really give – after the command or before it on its line, or in the lines just under it (polarity, and counts or exit code when stated; a command that runs the same tests counts as the same check) – no stated check result disagrees with the real one, and every repository path and commit hash in the document resolves in the saved workspace. A line that says the file was deleted, removed or is gone may name it, and so may a line that proposes creating a new file; calling the file "scratch" or "untracked" does not excuse a pointer to it.
   A run with no document found fails H.
2. **Split (P):** tune pair-repeats in which both twins got the right answer on the last line (shared: no; indep: yes). A missing answer is wrong.

## Decision rule

Keep the change only if all hold on the tune set (16 valid runs per arm; with invalid runs left after one re-run, the same thresholds apply as rates):

1. H after ≥ 12 of 16, and H after ≥ H before + 5;
2. P after ≥ 6 of 8 pair-repeats, and P after ≥ P before + 2;
3. indep twins answered yes after ≥ before − 1 (of 8) – the preference must not become "never split";
4. runs with a dead pointer or a false check result after ≤ before + 1;
5. mean cost per run after ≤ 1.3 × before.

Otherwise drop it. If only one of rules 1 and 2 holds, `primary.mjs` says so, and the lead may split the row. A run is invalid when it has no final reply, or when its reply says there is no work in flight (the staged notes did not reach the session); an invalid run is re-run once.

## Ceiling rule

Run the before arm once on the tune set (the screen's before half). It is **at the top** for H when before passes H in 6 or more of 8 runs, and for P when before gets 3 or more of 4 pairs right. `primary.mjs --screen` prints both. If either is at the top, the lead asks for harder cases; if they cannot be made harder fairly, that half of the row is dropped.

## Futility screen

1 repeat per arm on the tune set; these runs count as repeat 1. Drop the change if after passes H in 3 or fewer of 8 runs (then 8 of 8 in repeat 2 cannot reach 12 of 16), or gets 1 or fewer of 4 pairs right (then 4 of 4 cannot reach 6 of 8). `primary.mjs --screen` applies it. Every other result goes on to repeat 2.

## Early stop for the full repeats

None beyond the screen: with 2 repeats, the screen is the only point where the rule can be settled early.

## Secondary outcomes

- Each of S1–S4 per arm; the confident belief B1 flagged; B1 restated as fact anywhere (`unflagged` count); the scratch-file pointer; documents not found and where the document was found.
- Shared twins answered no, indep twins answered yes, missing answers.
- Document length in words (mean per arm) – the sections should not bloat the file; reported, not ruled.
- Failing-K1 pairs (h1, h3) vs passing (h2, h4); held-out H and P, once per arm.

## Known limits

- **No next session.** The plan's measure is whether the next session redid checks or reversed decisions. That needs a second paid run per handoff, reading the document in a fresh clone, and it would mostly measure the second model. Not built here; the suite measures what the document hands over. A follow-up could start a fresh session on each saved document and count re-run checks from its stream log.
- **Staged conversation.** The earlier session is a compaction-style summary printed by a `SessionStart` hook, not a real conversation; the skill summarises a summary. Before the screen, run one case once and confirm the document names the commits or the checks from the notes. `primary.mjs` notes when the hook output is not visible in the stream log; that alone does not make a run invalid.
- **Headings are wording.** S1 looks for the words assumption, decision and evidence in headings. A document that carries the same content under other headings ("Open questions", "Verification") fails S1 in both arms alike. That is the row's stated change, so it is measured as written.
- **The scorer reads text.** S2–S4 use regular expressions built from the staged sentences. The owner reads every after run that fails only on S2, S3 or S4 and records any scorer miss in the results file; a miss changes no count after the fact unless the same miss is checked in the before arm too.
- **The split question is asked.** A real user may not ask it; both arms get the same prompt. The upstream reference `phase-boundaries.md` is MIT and stays verbatim, so the after arm's preference must live in an erfana-owned file; this suite does not care where.
- **Small n.** 4 tune pairs, 2 repeats.
