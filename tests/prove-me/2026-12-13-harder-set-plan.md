# Plan for the second set-aside set

Written on 2026-12-13, before any job in `held-out-2/` existed. The first set-aside set was too easy: the agent without the skill found every gap, so no better score was possible.

## The set

- Ten jobs: seven with planted gaps and three clean.
- The writers do not see the skill, the earlier results, or the earlier set-aside jobs. They are told to make the gaps hard to find for a strong reviewer, not to favor any method.
- Gaps come from at least six kinds. Tests that cannot fail are at most one quarter of all gaps, because the practice jobs showed that the skill helps there.
- A second agent checks every gap and every clean job by running the code. Faults are fixed before the lock.
- No job is chosen, dropped, or changed because of how a tested agent scores on it.
- All checksums are in `frozen.sha256`, and the check of that file passes, before the first run.

## The runs

- Three runs per job and arm: 60 paid runs, plus at most one judge call each.
- Both arms run on the same day with the same model, task text, and scorer as before.
- A run without a usable report counts as zero gaps found. It is not replaced, unless the cause is outside the agent (a network or usage-limit error). Each replacement is listed.

## The pass rule

The skill passes only when all three are true for its 30 runs:

1. It finds every planted gap.
2. It has no false alarm.
3. Its score is better than without the skill: more gaps found, or the same number with fewer false alarms.

Every number is reported, also when the rule is missed. The skill is not changed because of this set. If the agent without the skill is at the top again, that is reported as "no gain shown".

## Added on 2026-12-13, before any job was locked or run

The owner asked for a stronger skill while the jobs were being written: a check of the proof against the session log, a second answer compared over many inputs, and a step that raises quality. These changes came from the owner and from new research, not from this set; the session that made them has not opened it. The skill is frozen before the first run on this set. The pass rule above stays the same.
