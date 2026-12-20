# Your first erfana session

*This page describes erfana v10.10.0. See the [changelog](../CHANGELOG.md) for what changed since.*

In this tutorial you install erfana and make a small practice project. Then you use the `erfana:draft-goal` skill to write a `/goal` condition for it. A `/goal` condition is a short text that tells Claude Code what "done" means. Claude Code can then keep working, turn after turn, until every check passes.

You do not need to write code. You copy a few commands into a terminal, and Claude does the rest. A terminal is the app where you type commands: Terminal on macOS, a terminal window on Linux, or Git Bash on Windows. Words such as plugin, skill, and marketplace are explained in the [glossary](explanation.md#glossary).

You work in a new folder on your own computer, and you delete it at the end. Nothing is published. As in every Claude Code session, what you type and the files Claude reads go to your model provider ([your data](../README.md#your-data)).

It takes about 15 minutes, or 25 with the optional spec step. The steps use Claude Code. If you use Qwen Code, see the note at the end of each step.

## What you need

- Claude Code, signed in and working.
- A terminal that runs `bash`. macOS and Linux have one. On Windows, install Git Bash.
- `git`, a tool that keeps the history of a folder's files. To check that you have it, run `git --version` in your terminal. If macOS offers to install it, accept and wait until it finishes.
- `jq`, a small tool that reads JSON, on macOS and Linux (macOS: install [Homebrew](https://brew.sh) first, then run `brew install jq`). The safety hooks need it. Safety hooks are small checks that block risky actions, such as deleting your files. On Windows, the hooks use Git Bash and `powershell.exe` instead. The tutorial works without them, but then the hooks protect nothing.

## Step 1 – install erfana

Start Claude Code in any folder:

```bash
claude
```

Inside the session, add the erfana marketplace and install the plugin:

```text
/plugin marketplace add qodeca/erfana-skills
/plugin install erfana@erfana-skills
```

Quit Claude Code (type `/exit`), so the skills and hooks load fresh next time. In your terminal, run `claude plugin list`. Look for `erfana@erfana-skills` with `Status: ✔ enabled`. To check the safety hooks, start Claude Code again and ask it to run `sudo -n true`. This harmless command asks for administrator rights, and the hooks should block it. The other checks are in [check the install](how-to.md#check-the-install).

Type `/exit` again, so you are back in your terminal for Step 2.

On Qwen Code, run `qwen extensions install qodeca/erfana-skills:erfana` in your terminal instead, and accept the prompt it shows. If `qwen extensions list` already shows `✓ erfana (x.y.z)`, [update it](how-to.md#update-on-qwen-code) instead. `install` refuses when erfana is already there.

## Step 2 – make a practice project

<!-- scripts/check-docs.sh runs the first bash block below: keep the "## Step 2" heading, and keep PASS as its last line of output. -->

Copy the whole block below into your terminal and press Enter. You do not need to read the commands. They make a new folder with a tiny program that greets a name, and a test that checks it:

```bash
mkdir ~/erfana-tutorial
cd ~/erfana-tutorial
git init
printf '#!/usr/bin/env bash\necho "Hello, $1!"\n' > greet.sh
printf '#!/usr/bin/env bash\nout=$(bash greet.sh Ada)\nif [ "$out" = "Hello, Ada!" ]; then echo PASS; else echo "FAIL: $out"; exit 1; fi\n' > test.sh
bash test.sh
```

The last command prints:

```text
PASS
```

You now have a folder with two files. `greet.sh` greets a name, and `test.sh` checks that it works. One thing is missing. When you give `greet.sh` no name, it prints `Hello, !`. Fixing that is the task you will describe in a goal.

## Step 3 – start Claude Code in the project

From the same folder, start Claude Code:

```bash
claude
```

If Claude Code asks whether you trust the files in this folder, say yes. You created them a moment ago.

Check that erfana loaded. Type `/erfana:` and look at the list that appears. It shows the erfana skills and commands, including `/erfana:draft-goal`. If the list is empty, see the [install how-to](how-to.md#install-on-claude-code).

On Qwen Code, run `qwen` instead and look for `/erfana:draft-goal`. On Qwen Code, skills keep the `erfana:` prefix, and only the commands go without it.

## Step 4 – ask for a goal

Type this as your message and press Enter:

```text
/erfana:draft-goal when greet.sh gets no name, make it print how to use it and stop with exit status 1, and keep test.sh passing
```

The skill reads `greet.sh` and `test.sh`. It looks for a real command that proves the work is done. It does not change any files.

This example works only inside the practice folder from Step 2, because the skill needs `test.sh` as its check. In another folder, describe a task about your own files instead. If the skill finds no command that proves the work is done, it may print **Needs clarification**.

It may then ask you one to three short questions. For example, it may ask which check proves the work is done, or how many turns to allow. Each question comes with options, and the recommended one comes first. Pick the recommended option each time.

On Qwen Code, type the same message.

## Step 5 – read your goal

The skill ends its reply with your goal. The exact wording differs from run to run, but the shape is always the same:

- One or two sentences that say what the goal will make Claude do, and which choices it made for you. The task is small, so it may also say it could just make the change. That is expected.
- A line `===== GOAL – START (copy the /goal line below) =====`.
- A code block with one line that starts with `/goal Outcome:` and then lists `Done when:` checks, `Owner decisions:`, `Not in scope:`, and a `Bound:` (a turn limit).
- A line `===== GOAL – END =====`.
- A short "How to use it" list, and sometimes an "Assumptions" list.

Look at the `Done when:` part. At least one check names a command, such as `bash test.sh`, and asks Claude to show its result. That is what lets the goal finish. Claude Code's goal evaluator reads only the conversation, so it counts only what Claude shows there.

You have finished the task: you have a `/goal` condition you can paste. If the skill printed **Needs clarification** instead, something was missing. Answer what it lists, then run Step 4 again.

## Step 6 – run the goal (optional)

To watch the goal work, type `/copy` and pick the code block. Or select the single `/goal` line inside it, without the marker lines. Paste it as your next message and press Enter. Claude changes `greet.sh`, runs the checks, and shows the results until every check passes. If Claude Code asks for permission to change the file or run a command, allow it.

This is safe to try. The practice folder is not linked to any online service, so nothing can be published. The goal's `Not in scope:` part also rules out actions you cannot undo.

Type `/goal` alone to see progress, or `/goal clear` to stop early.

## Step 7 – write a spec for the same change (optional)

A goal says when work is done. A spec (short for specification) says what to build. Try the `erfana:spec` skill on the same small change, still inside `~/erfana-tutorial`:

```text
/erfana:spec create a spec: when greet.sh gets no name, it prints how to use it and stops with exit status 1
```

What happens:

1. The skill recommends a size of spec, called a tier, and says why. For a change this small it is T1. Accept it.
2. It may ask one or two questions, such as what the help text should say. Answer in a few words.
3. It shows the requirement it will write, with an ID such as `001-FR-001` and its acceptance criterion `001-AC-001`. Say yes.
4. The project has no specs yet, so it creates `specs/registry.json` and tells you so. It then writes the spec folder `specs/spec-t1-001-<slug>/` with `manifest.json` and `spec.md`. The skill picks the `<slug>`, a short name, from your words.
5. A separate checker agent reviews the spec, and the skill reports what it found.

Check the result in your terminal:

```bash
ls specs
```

The output lists `registry.json` and the new `spec-t1-001-…` folder. The skill wrote files only under `specs/`, and it saved nothing to the folder's history. On Qwen Code, type the same message.

## Step 8 – clean up

Quit Claude Code with `/exit`. Then delete the practice folder with these commands. They delete only `~/erfana-tutorial`:

```bash
cd ~
rm -rf ~/erfana-tutorial
```

erfana stays installed for your real projects.

## What you learned

- How to install erfana and check that its skills loaded.
- How to start a skill by name with `/erfana:<name>`.
- How an erfana skill reads your project first, then asks only what it cannot find out and recommends an answer.
- What a good `/goal` condition contains: one outcome, checks with visible proof, and a turn limit.
- How a spec turns one change into numbered requirements with acceptance criteria.

## Next steps

- Use a goal on real work, or let erfana set up a longer run: [run an unattended session](how-to.md#run-an-unattended-session).
- Write requirements before you build: [write a requirements spec](how-to.md#write-a-requirements-spec).
- Find the skill for your next job: [pick the right skill](how-to.md#pick-the-right-skill).
- Look up every skill and its options in the [reference](reference.md).
- Read [how erfana is built](explanation.md#how-erfana-is-built).
