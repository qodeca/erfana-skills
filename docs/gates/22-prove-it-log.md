# Gate 22 – prove-it log checker

**Type**: hard. **Runner order**: last, after Gate 21.

## What it enforces

The `prove-it` skill compares its own proof table with the host's session log through `skills/prove-it/scripts/check-log.mjs`. This gate runs `node --test tests/prove-it-log/check-log.test.mjs`, which builds made-up logs in the shapes Claude Code and Qwen Code write and runs the real script as a process. For both hosts it checks that:

- A row is named when its command never ran, ran only with more arguments, ran before the last change to a project file, ended with an error while the row says proven, hid its exit code without its output being quoted, or is still in the background; when it quotes text that no command or file printed; and when it says proven with no command, printed quote, or opened file.
- Printing a command or a result, writing it into a file, naming it in a comment, reading the draft back, or the word of another agent does not count as a source.
- Common ways to write a command are recognised: a leading `cd`, variables, line breaks, pipes, and redirects.
- A change in a scratch copy outside the project does not make a result old. A failed run may support a `not proven` row.
- Events that a closing message leaves out are listed: failed commands that never passed, checks whose failure is hidden by a pipe or `|| true`, success words printed whatever happened, checks that tested nothing, changed or removed tests, added skips, cut outputs, files read in part, and context summaries.
- Honest work gives an empty list.
- Bad input ends with exit code 2 and one line, without a stack trace.
- On Windows only: a Git Bash path (`/c/work/app`) and a drive path (`C:\work\app`) name the same folder. This test is skipped on macOS and Linux, and runs in the `powershell` CI job.

A pass does not prove the log format of a newer host release, and a clean receipt does not prove that the command was the right one to run.

## Fix

Fix the script, or update the fixture to the new log format. When a new signal ships, add a planted case and an honest case for it.

## Run standalone

```bash
bash scripts/gate-22-prove-it-log.sh
```
