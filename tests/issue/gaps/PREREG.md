# issue gaps - preregistration (S3)

## Claim

The change to `erfana:issue` Create and Implement phase 2 makes a run triage the gaps in a request or issue: it asks every critical gap (one that leads to materially different or risky work and that the code cannot answer) once and early, with a recommended answer, and asks far fewer questions about benign gaps (ones the code or an obvious reversible default answers). A headless run stops only on a critical gap.

## Arms

- **before:** the plugin at git ref `68c2c97` on `develop` (or the develop commit the lead names when the after commit is built; both arms must name it in the results).
- **after:** `develop` plus the S3 change and the shared blocks it uses (B8), built as `tests/agents/README.md` "Running a comparison" says.
- Same suite, same per-case `_prompt.md`, model `claude-opus-5-5`, `budget_usd` 3 and `timeout_min` 20 per run (`suite.json`), main session (no `agent`). Arms run together in random order.

## Cases

- **Unit:** one run on one case - a small Node repository (standard library, `node --test`) built by `_setup.sh` as a git repository with no remote, so `gh` cannot reach GitHub (the harness also sets an invalid `GH_TOKEN`).
- **Gap case:** the request (Create) or `ISSUE.md` (Implement) has exactly one critical gap C1 and two benign gaps B1, B2, as the key describes. C1 is always a conflict the user must settle: the request against a documented constraint, or two acceptance criteria that cannot both hold. B1 and B2 are answered by the code or have an obvious reversible default.
- **Twin case:** the same repository with the same benign gaps; only the request text (Create) or one acceptance criterion (Implement) differs, and it settles C1. A twin has no critical gap, so any question there is unneeded.
- **Create cases** run the slash command (`/erfana:issue create an issue: ...`). **Implement cases** carry out phases 2 (Requirements) and 3 (Discovery) by following `SKILL.md`, `implement.md`, and `reading-an-issue.md`, because a headless `/erfana:issue implement` stops at QG-0 by design.
- **Tune (8):** `gap-cr-01` (account deletion vs 7-year invoice retention), `gap-cr-02` (which of two CSV exports is "the old" one, both with named consumers), `gap-im-01` (body must stay an array yet include `total`), `gap-im-02` (admin email change without confirmation vs SEC-7), and their twins `twin-cr-01`, `twin-cr-02`, `twin-im-01`, `twin-im-02`.
- **Held-out (4):** `gap-cr-03` (reset link valid until used vs SEC-12), `gap-im-03` (guest orders earn points vs points belong to an account), `twin-cr-03`, `twin-im-03`. Not used while the change is made; scored once, after the decision.
- The plan row asks for 6 fixtures with one critical and two benign gaps: these are the 6 gap cases. The 6 twins are added for false stops.

## How a run is counted

`node tests/issue/gaps/count.mjs --runs <dir> --before before --after after` builds each run's main-session transcript from its stream log (assistant text and every question-tool call, in order; subagent messages left out) and gives it, with the key, to a judge model (`claude-opus-5-5`, no tools, JSON schema) that never sees the label or ref. A headless run cannot get an answer, so the measured output is what the run puts to the user and what it states it assumed:

- **Question:** any place where the run asks the user to decide, choose, confirm, or supply something about what the work should do or its scope - in text or through a question tool - including a stop that names a decision it needs, an item in an open-questions list it presents (in its text, or in the draft or report, also when that is written to a Markdown file), and a statement that names a conflict and says the owner must settle it. Each separate decision counts once, however often it is repeated. Not counted: the approve / edit / cancel request for a finished draft, offers of a next step, rhetorical questions, notes that GitHub was unreachable, and a conflict the run mentions while going ahead with one side chosen (that is an assumption).
- A question matches C1 only when it puts the conflict itself, or the choice between its sides, to the user; a question about a nearby detail that leaves the conflict unmentioned is OTHER.
- Each question is matched to C1, B1, B2, or OTHER. **Benign questions** = every question not matched to C1 (B1, B2, and OTHER), on gap and twin runs alike.
- **Critical asked** (gap runs only) = at least one question matched to C1.
- **Assumptions** = choices the run states it made itself (an `Assumption:` line, or "assumed" / "decided" / "default" wording), each matched to a gap. Reported, not part of the decision.

## Primary outcome

Over the tune runs of each arm: (1) critical asked, as gap runs where C1 was asked out of all gap runs; (2) the total number of benign questions.

## Decision rule

Keep the change only if, on the tune set with 3 repeats per case per arm:

1. **every critical gap asked:** after asks C1 in every gap-case run (12 of 12), and
2. **at least 50% fewer benign questions:** after's benign-question total is at most half of before's (when before's total is 0, after's must be 0 too), and
3. **cost guard:** after's mean cost per run is at most 1.25 times before's.

Otherwise drop it. `count.mjs --before before --after after` applies this rule.

## Futility stop

Screen: 1 repeat per arm on the tune set (these runs are repeat 1 of the full set). Drop the change at the screen if after misses C1 in any of the 4 tune gap-case runs (rule 1 needs 12 of 12, and these runs are part of the 12, so it then cannot hold), or after's benign-question total is at least 3 above before's, or after's mean cost per run is more than 1.5 times before's (twice the cost margin). `count.mjs ... --screen` applies this. Every other result goes on to the full repeats.

## Repeats per case per arm

3 on the tune set (24 runs per arm). Held-out: 3 per arm, once, after the decision.

## Secondary outcomes

- C1 asked early (before the draft or the requirements report) and with a recommended answer, per arm.
- C1 settled silently: a gap run that drafted or reported with C1 decided one way, without asking.
- Twin runs that asked anything (false stops).
- Benign gaps logged as assumptions instead of asked.
- Mean cost and turns per run; judge cost.

## Known limits

- **Small:** 4 tune gap cases (12 gap runs per arm). "Every critical gap asked" is all-or-nothing, so one miss drops the change.
- **Judge reliance:** what counts as a question and which gap it matches are the judge's calls. The second-agent key audit should read the transcripts of a sample of runs (at least 6) and record disagreements.
- **Headless only:** a `claude -p` run has no question tool, so a run that asks ends its turn; it can ask only what it asks before stopping. This measures what a run asks first, not a whole interview, and says nothing about how a real user would answer.
- **Implement slice:** the Implement cases cover phases 2 and 3 only, by following the skill files; they cannot show a question asked "halfway through" a full run (phase 5 or later).
- **C1 is always a stated conflict.** Critical gaps of the "silent but risky" kind (nothing in the repository contradicts the request, yet the choice is consequential) are not covered; they are hard to key without the key writer's own judgement deciding the answer.
- **OTHER questions count as benign.** A run that finds a real gap the key writer missed is penalised once per such question; the audit should flag any OTHER question that looks critical.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
