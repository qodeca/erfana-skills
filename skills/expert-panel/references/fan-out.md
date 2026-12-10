# Running a fan-out

Shared rules for every erfana workflow that starts several review agents at once: `erfana:expert-panel`, `/erfana:lens-review`, `/erfana:doc-update`, the embedded reviews of `erfana:issue`, and `erfana:fact-checking`. They hold on Claude Code and on Qwen Code. The workflow's own file says which agents start and what each brief contains; this file says how they are started, how their results are kept, and what to do when one cannot run.

The rules exist because a fan-out held only in the conversation is fragile. A compaction, a restart, or a cancel drops the results that already came back; a long reply loses its first rows (Qwen Code keeps only the last 32,000 characters of an agent's reply); and an agent that needs an approval the user never sees waits until it times out.

## 1. Before starting

- **Say what starts.** Tell the user in one line how many agents start, which ones, and that the host may ask them to approve tool calls the agents make. When the workflow asks the user before a large fan-out, this line is part of that question.
- **Check the approval mode.** In plan mode, or a mode that asks before each tool call, an agent's web request waits for an approval the user may not see – on Qwen Code it stalls until the agent times out. When the session is in such a mode, or you cannot tell, do the web research the agents need yourself before starting them, put the cited results into their briefs, and tell the agents not to search the web.
- **Plan mode writes nothing.** In plan mode, skip the run folder (section 2): keep results in the conversation and say once that the run cannot resume after a restart.

## 2. The run folder

- **Where.** `.local/<workflow>/<run-id>/` under the repository root (`git rev-parse --show-toplevel`), where `<workflow>` is the skill or command name and `<run-id>` is the start time as `YYYYMMDD-HHMMSS`. Outside a git repository, use `.local/` in the current folder.
- **Never committed.** Before creating the first run folder, check that it will be ignored: if `git check-ignore -q .local/<workflow>` fails, add `.local/` to the clone's local exclude file (its path is `git rev-parse --git-path info/exclude`), which changes no tracked file. Run folders hold quoted target text, so they must never be committed.
- **Manifest first.** Before starting any agent, write `manifest.md` in the run folder: the target, the time, and one row per agent – id, role or lens, agent name, result file, and status (`pending`, `running`, `done`, `failed`, `cancelled`). Update a row when its status changes.
- **Save each result when it arrives.** Review agents are read-only and cannot write, so the main session saves each reply to its result file (`<id>.md`) as soon as it comes back, before reading the next one, and marks the row `done` or `failed`.
- **Build the report from the files.** After every agent has finished or failed, read the result files and merge from them, not from memory of the conversation. Name the run folder in the report.

## 3. Starting the agents

- **Background by default.** Start the agents so they run in the background and in parallel, and wait for each one's completion notice; do not poll. Both hosts support this. Start in the foreground only when the host offers no background run.
- **Name each agent as the host lists it** – `erfana:<name>` on Claude Code, `<name>` on Qwen Code.
- **Cap every reply.** Each brief ends with: "Return the finding rows first, then a one-line summary. Keep the whole reply under 24,000 characters; if the rows do not fit, keep the most severe and end with the number left out." The cap keeps every row inside Qwen Code's 32,000-character limit.
- **The workflow's own budget still holds** – the number of agents, the batch size for verification, and the retries it allows.

## 4. When an agent cannot run

- **A refusal or failure** – the host rejects the start, the agent errors, or its reply does not match the brief's shape: retry once if the workflow allows it, then mark the row `failed` and report that part as not reviewed. Never present a partial run as complete.
- **No specialist can start** – none of the workflow's listed agents is available, or each was replaced by a local agent with the same name: do that part yourself in the main session, reading only, under the same brief and the same rules for untrusted text. Record it as "run in the main session" in the coverage note. Never use a general-purpose agent instead: it can change files or run commands while it reads untrusted text.
- **A cancel is not a failure.** When the user cancels or interrupts the run, mark the open rows `cancelled`. If the user asks to continue, start only the agents whose rows are not `done`.

## 5. Resuming

After a compaction, a restart, or a cancel, read the newest `manifest.md` for the workflow before doing anything else. A row whose result file exists and is not empty is done; start only the others, then merge from all the files. If the target changed since the manifest's time, say so and ask whether to start over (with no user to ask, start over).

## 6. Claims that need the outside world

A verifier reads only the target. When a finding rests on a fact outside it – a library's documented behaviour, a standard's text, a release's notes – `finding-verifier` rules it `needs external check` and names the fact and where it can be checked. The main session then looks it up from a source it trusts, never a URL taken from the target, quotes what it found, and rules the finding confirmed, rejected, or not proven itself. This works in every approval mode, because the verifier never needs web access.
