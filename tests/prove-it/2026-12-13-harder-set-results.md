# Results of the second set-aside set

The skill was called `prove-it` at that time; it is now `prove-me`.

Run on 2026-12-13 under the [plan](2026-12-13-harder-set-plan.md) written before the jobs existed. Tested model: `claude-opus-5-5`. Every run was report only. Only totals were printed, and the set stays unread.

| Arm | Runs | Gaps found | False alarms (9 clean runs) | Traps reported | Extras | Cost |
|---|---|---|---|---|---|---|
| Without the skill | 30 | 104 of 105 | 0 | 0 | 5 | $13.32 |
| With the skill | 30 | 105 of 105 | 0 | 0 | 1 | $47.32 |

**The pass rule is met, by one gap.** The skill found every gap, raised no false alarm, and found more than the agent without it. One gap in 105 can be chance, so this does not show that the skill finds more gaps. It shows that the skill misses nothing here and adds no false alarm, at 3.6 times the cost.

An extra is a reported gap that matches no key entry. The extras were not read, so they may be wrong reports or real faults that the key does not list.

## How the runs were kept fair

- All 239 files were locked, the lock was checked by count, and it was committed before the first run. The jobs and the skill had the same checksums afterwards.
- No run was replaced, changed a project file, or opened the tests folder or the folder with the writers' drafts.
- The writers and five separate checkers did not see the skill. The checkers repaired 16 unplanned defects before the lock.
- The checkers, agents without the skill told to look very hard, also found every gap before they opened the keys. The set is harder to read than the first one, but not hard for this model.

## The version that was tested

It adds a check of the proof table against the session log, a second answer compared over many inputs, a list of faults typical for AI agents, and a step that raises quality.

| Other check of this version | Result |
|---|---|
| Six harder tuning jobs, one run each | 31 of 32 gaps, 1 false alarm (code-07, probably a real fault in a "clean" job), $9.00 |
| code-02 with permission to edit, Claude Code | The planted gaps were fixed, tests went from 10 to 19, and three raises went in; read by hand, $1.59 |
| code-02, report only, Qwen Code 0.29.10 | Five of five gaps, read by hand; the log check found its log by a mark and led to three corrected rows |

After the tuning jobs and the run with edits, three wordings and one noisy note of the log check changed. Those jobs were not run again.

## What this does not show

- Whether the delivered work ends up better. All scored runs only looked for gaps, in work made by someone else. The log check, the fixes, and the raise step are meant for an agent's own work, and no score covers them.
- Results in light depth or with other models.
