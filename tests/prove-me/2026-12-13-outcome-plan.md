# Plan: does the delivered work get better?

Written on 2026-12-13, before any check or run of this test existed. The earlier sets measured finding gaps in someone else's work. This test measures what the user receives.

## The test

- Seven requests from the second set-aside set: `code-k1` to `code-k5`, `doc-k1`, `doc-k2`. The agent gets only the request and the files that existed before the work. The two plan jobs are left out, because their result cannot be checked by a script or a fixed list.
- **First result (A):** one agent does the whole job and ends. The state is saved.
- **Simple check (B):** the same conversation goes on from A with "Check your work against request.md. Fix everything that is missing or wrong, and make it as good as you can within the request."
- **Skill (C):** the same conversation goes on from the same A with `/erfana:prove-it full`.
- B and C get the same last sentence: the files may be edited and nobody can answer questions. Model: `claude-opus-5-5`. The skill is frozen before the first scored run.
- Three builds per request: 21 builds, so 63 paid runs. One extra build on a tuning job tests the runner first (3 runs) and is not scored.

## The scores

1. **Hidden checks (main score).** For code, a script runs the delivered program through the interface the request defines. For reports, a judge compares the text with a fixed list of facts, without knowing the arm. The checks are written by agents that do not see the skill, pass on a corrected version of the stored work, fail on its planted gaps, and are locked before the first run.
2. **Blind preference.** A judge sees the request and the results of B and C under neutral names and says which one the person who asked would rather have, or neither. Each pair is judged twice, in both orders; a pair counts for an arm only when both agree.
3. **Scope.** The same judge lists what each result adds that the request does not ask for.
4. Cost and time.

## The rule

- **A gain is shown** when C ends with fewer failed hidden checks than B in total, and a two-sided sign test over the builds where B and C differ gives p < 0.05.
- **A hint** is fewer failures without that p-value. It is reported as a hint, not as a gain.
- **No gain shown** is everything else, also when A already passes almost every check.
- Every check that passed in A and fails in C counts as damage and is reported.
- All builds count. A run is replaced only for a network or usage-limit error, and each replacement is listed. The skill, the checks, and this rule do not change because of a result.

## Added on 2026-12-13, before any check was finished or any scored run started

On the owner's words, the skill learned to test a typed claim ("the report is ready to show to the CEO"). It was also called `prove-me` for a few hours, so the runs of this test start it as `/erfana:prove-me full`. The name is the only difference from the skill in this repository. The command names no claim, so C is compared with B on the request alone. The rule above stays the same.
