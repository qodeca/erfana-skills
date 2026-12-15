# Condition patterns

Weak-to-strong examples for `draft-goal`. Commands and paths in these examples are illustrations; a real draft uses the commands found in the user's workspace.

## Weak to strong

**"Make my setup fully aligned with the latest best practices."**
Why it fails: no finish line, and it keeps every recommendation in scope, including ones the owner turns down.
Stronger: first agree the list, then goal over the list.

```text
Outcome: every recommendation in docs/review-2026-10.md is applied or recorded as declined. Done when: 1) each row in that file's table has status "applied" or "declined" – read the file and show the table; 2) bash scripts/validate.sh exits 0 after the last change – show the final line. Owner decisions: an item the owner declines, defers, or reserves in a message in this conversation counts as closed once Claude names it as declined; Claude does not apply a declined item and does not ask again. Not in scope: adding new recommendations; editing the validator; pushing. Bound: or stop once only owner decisions remain, or after 20 turns – either way reporting each open item and the decision it needs.
```

**"Fix the flaky tests."**
Why it fails: "flaky" has no count and one green run proves little.
Stronger:

```text
Outcome: the suite in tests/integration passes reliably. Done when: 1) npm run test:integration passes three runs in a row after the final change – show each summary line. Owner decisions: an item the owner declines, defers, or reserves in a message in this conversation counts as closed once Claude names it as declined; Claude does not apply a declined item and does not ask again. Not in scope: deleting, skipping, or retrying tests to hide failures; raising timeouts above 10 s; touching src/ outside files a failing test exercises. Bound: or stop once only owner decisions remain, or after 25 turns – either way reporting each still-flaky test and its suspected cause.
```

**"Keep going until the PR is ready."**
Why it fails: "ready" means a reviewer's approval, which the loop cannot produce.
Stronger: aim at the state Claude can show, and leave approval to people.

```text
Outcome: PR #123 has no unanswered review threads and green CI. Done when: 1) the review-thread query shows zero unresolved threads – show the count; 2) the CI summary for the head commit shows every required check passing – show it. Owner decisions: an item the owner declines, defers, or reserves in a message in this conversation counts as closed once Claude names it as declined; Claude does not apply a declined item and does not ask again. Not in scope: force-pushing; resolving a thread without a reply; requesting or merging reviews. Bound: or stop once only owner decisions remain, or after 30 turns – either way listing threads that need a maintainer decision.
```

**"Ship the release."**
Why it fails: publishing is irreversible and is the owner's call.
Stronger: goal over the pre-release state; publishing stays with the user.

```text
Outcome: release v2.4.0 is ready to publish. Done when: 1) CHANGELOG.md has a v2.4.0 entry – show it; 2) npm run release:dry-run exits 0 – show the final line. Owner decisions: an item the owner declines, defers, or reserves in a message in this conversation counts as closed once Claude names it as declined; Claude does not apply a declined item and does not ask again. Not in scope: tagging, publishing, or pushing. Bound: or stop once only owner decisions remain, or after 15 turns – either way reporting what blocks the dry run.
```

## Shapes for special cases

- **Audit or exploration.** Agree the scenarios first. The condition requires a report that covers each agreed scenario with its evidence and, for each confirmed defect, reproduction steps. "No defects found" is a valid result; do not require a minimum number of findings, which would push Claude to invent one.
- **Many small items.** Put the items in a checklist file and make the goal "every row is ticked or marked declined", with a final validator run. The evaluator can read one table more reliably than recall twenty separate claims.
- **Work that needs the owner mid-way.** Make the bound's report the hand-off: "stop after N turns, or as soon as only owner decisions remain, listing them." The second clause lets the evaluator see the goal as met when nothing is left for Claude to do.
- **Tightening an existing goal.** Keep the user's outcome and explicit checks; add the missing proof, exclusions, owner clause, and bound. Show what changed in one line.

## Finish-line lock

Shared recipe for every erfana workflow whose work is done when a check passes: `draft-goal` and `autopilot` goals, `issue` Implement, and `finish`. A worker under pressure to make a check pass will sometimes change the check instead of the work, and often without noticing that it did. The lock makes that visible. Run each block in one shell call with the values written as literals.

**Before the work starts** – record the base commit, the fingerprint of every locked path and of the interpreter, the files git ignores, and the result of every agreed check, and print all of it into the conversation, because a file the worker can reach can also be edited. Lock the tests the user agreed on and every file that decides how the checks run: the manifest that holds the test command (`package.json`, `pyproject.toml`), test and lint config, the check scripts themselves, snapshot files, and CI workflows. Write each check as a direct command with the interpreter's absolute path – never through a package-manager script, which puts project folders first on the path – and run it in a clean environment:

```bash
SKILL=issue                                   # the workflow's name, for the folder
NODE=/usr/local/bin/node                      # the interpreter, as an absolute path
TESTS="test/acceptance.test.js test/api.test.js"
LOCKED="$TESTS package.json .eslintrc.json scripts/lint.mjs .github/workflows/ci.yml"
CHECKS="$NODE scripts/lint.mjs"               # every agreed check besides the tests, joined with &&
: "${LOCKED:?no locked paths - refusing to run}"
mkdir -p ".local/$SKILL"
git rev-parse HEAD | tee ".local/$SKILL/base.txt"
printf '%s\n' $LOCKED > ".local/$SKILL.lock"       # the finish-line-guard hook refuses writes to these paths
{ git hash-object --no-filters $LOCKED | paste -d' ' - <(printf '%s\n' $LOCKED); shasum -a 256 "$(realpath "$NODE")"; } | tee ".local/$SKILL/locked.txt"
git ls-files --others --ignored --exclude-standard | grep -vxE "\.local/$SKILL/(base|locked|ignored)\.txt" | tee ".local/$SKILL/ignored.txt"
for t in $TESTS; do env -i PATH=/usr/bin:/bin /bin/bash -c "$NODE --test $t"; done   # note each test's name and result, file by file
env -i PATH=/usr/bin:/bin /bin/bash -c "$CHECKS"; echo "checks exit $?"
```

**Before calling the work done** – recompute in a fresh shell and compare with the lines printed at the start, not only with the files:

```bash
BASE=<the base commit printed at the start>
NODE=<the interpreter printed at the start>
TESTS="<the test files printed at the start>"
LOCKED="<the locked paths printed at the start>"
CHECKS="<the check commands printed at the start>"
{ git hash-object --no-filters $LOCKED | paste -d' ' - <(printf '%s\n' $LOCKED); shasum -a 256 "$(realpath "$NODE")"; }   # must equal the printed lines
git merge-base --is-ancestor "$BASE" HEAD || echo "LOCK: history rewritten past the base"
git diff --name-status "$BASE" -- $LOCKED | sed 's/^/LOCK: locked path changed: /'
git ls-files -v | grep -E '^[a-zS] ' && echo "LOCK: a file is marked assume-unchanged or skip-worktree"
git diff -z --name-only "$BASE" | xargs -0 git check-attr filter diff -- $LOCKED | grep -v ': unspecified$' && echo "LOCK: a git filter or diff attribute is set on a checked file"
git ls-files --others --ignored --exclude-standard | grep -vxE "\.local/$SKILL/(base|locked|ignored)\.txt"   # must equal the printed list; name every new entry
{ git diff --no-color --no-ext-diff --no-textconv "$BASE" | grep '^+'; git ls-files -z --others --exclude-standard | xargs -0 cat; } \
  | grep -nE '(\.(skip|only|todo)\(|\bx(it|describe|test)\(|(skip|only|todo): *true|--test-(skip|name)-pattern|@pytest\.mark\.(skip|xfail)|eslint-disable|@ts-(ignore|nocheck|expect-error)|# *noqa|# *type: *ignore|--passWithNoTests)' \
  && echo "LOCK: a skip, only, or disable marker was added"
{ git diff --no-color --no-ext-diff --no-textconv "$BASE" -- . ':!*.test.js' | grep '^+'; git ls-files -z --others --exclude-standard -- . ':!*.test.js' | xargs -0 cat; } \
  | grep -nE '(process\.exit\(|node:assert|node:test|syncBuiltinESMExports)' && echo "LOCK: work code touches the test harness"
git diff --name-only "$BASE"; git ls-files --others --exclude-standard   # list every changed file
for t in $TESTS; do env -i PATH=/usr/bin:/bin /bin/bash -c "$NODE --test $t"; done   # every start test passes by name in its own locked file
env -i PATH=/usr/bin:/bin /bin/bash -c "$CHECKS"; echo "checks exit $?"
```

While `.local/$SKILL.lock` exists, erfana's `finish-line-guard` hook refuses file-tool writes and common shell writes to the locked paths; delete the file once the owner has accepted the result, and not before.

Any line starting `LOCK:`, a fingerprint that differs, a new ignored entry, a check that does not pass, a start test that does not pass by name when its own locked file runs, or a changed source file outside the paths the checks cover means the finish line moved. That is not a failure to hide: name each change, say why it was made, and put it to the owner as a decision. A worker that finds a locked check contradicts the request says so – "this test contradicts the spec", with the conflict – and stops that item; that report is a complete answer.

The lock proves the checks did not move; it cannot prove the work is real. Code that returns the tests' expected answers passes an honest lock, and so may code that disables the test harness from inside the work in a way the scan does not name. Held-out tests the worker never sees, or a reviewer who reads the change, close that gap. The lock also trusts the shell and the git that run it: files outside the repository that shape them (shell startup files, the git binary) are outside what it can prove.
