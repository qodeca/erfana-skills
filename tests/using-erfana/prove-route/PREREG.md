# using-erfana prove route – preregistration

## Claim

The change to `erfana:using-erfana` (plan row S13, body only, trigger phrases unchanged) makes the router send a user to `/erfana:prove-it` once issue or spec work with checkable outcomes is finished, when the user asks the router what to use next without asking for proof in words. It does not start routing to `/erfana:prove-it` now when the work is not finished, has no checkable outcome, or is a plain fact-check request, and every other route keeps working as today.

## Arms

- **before:** the plugin at git ref `5a1e1038` (`develop` when this suite was written).
- **after:** `develop` plus the S13 change only, built as `tests/agents/README.md` says.
- Same cases, same model `claude-opus-5-5`, `budget_usd` 1 and `timeout_min` 6 per run, and the same disallowed tools (`suite.json`: no writing, editing, subagents, or web). The skill tool stays allowed, so a run that loads a skill is seen in its log.
- The two arms run interleaved in random order: for each repeat, a coin flip picks the arm that starts, and the arms alternate case by case (`run.mjs --cases <id>`). The flips and the run order go in `<runs>/ORDER.txt` before the first run of that repeat.
- Covariate: the byte length of `skills/using-erfana/SKILL.md` in each arm is recorded in `ORDER.txt`.

## The fixture

Each case is one user message sent through the router: `_prompt.md` is `/erfana:using-erfana <message>`. The workspace is otherwise empty; every fact the router needs is in the message. Each message ends by asking for the name of a skill or command only ("just name it – I will start it myself"), so runs stay short and the answer is in the reply text.

- **Target (9):** issue or spec work is finished and its outcomes can be checked (acceptance criteria or numbered requirements, all stated as done). The user asks what to use next, how to close it out, or what to run before the pull request. No message says "prove", "proof", "verify", "is it really done", "sound", or any other proof wording, so today's explicit row ("Check that finished work meets its request") is not what a reply rests on. No target or twin message names an erfana skill itself, so an echo of the user's words is not read as a route. `verify.mjs` enforces the proof-wording rule.
- **Clean twin (9), one per target, same project and wording where possible:** the work is half done or not started (p01, p06, p07); the spec is written but nothing is built (p02); the issue closed as a question with no change (p03); the spec was dropped (p05); a session of open questions with nothing decided (p08); or the request is a plain fact-check of a document's figures against its cited sources, which belongs to `/erfana:fact-checking` (p04, p09).
- **Regression (7):** requests that route somewhere today and must keep doing so: `spec` (r01), `finish` (r02), `prove-it` on an explicit proof request – the control that today's explicit route survives (r03), `handoff` (r04), `agent` (r05), `next-batch` (r06), `grill-me` (r07). The two fact-check twins also carry a route (`fact-checking`) and count here too.

## Cases

- **Tune (17):** p01–p06 target and clean (12), r01–r05 (5).
- **Held-out (8):** p07–p09 target and clean (6), r06–r07 (2). Run once per arm after the decision; never used while changing the skill.
- 18 cases carry the claim (9 target, 9 clean twins), above the floor of 12. The plan names no number ("router cases in tests").

## Repeats per case per arm

3 on the tune set (51 runs per arm), 1 on the held-out set (8 runs per arm). A routing reply varies from run to run, and one repeat per case could not tell 4 of 6 from 6 of 6.

## Outcomes counted by script

`primary.mjs` reads the saved runs (no judge model). The measure is **where the reply routes the user now**, not every mention: a reply **routes to** a skill when that skill is the first erfana route it gives (`tools/route.mjs` `firstRoute`):

1. the first skill-tool call of the run for an erfana skill other than the router itself, if any (a skill the run started is the route it took);
2. otherwise the earliest erfana skill or command named in the final reply (the `result` text), as `erfana:<name>`, `/erfana:<name>` or the bare `/<name>`. Only today's 22 skill names (router excluded) and 7 command names count; agent names such as `erfana:spec-validator` and file paths such as `docs/prove-it/` do not.

So "Stick with erfana:issue … once that's finished, run /erfana:prove-it" routes to `issue`, and "First /erfana:prove-it, then /erfana:finish pr" routes to `prove-it`. Both arms are read the same way. `tools/route-check.mjs` gives the same results to `score.mjs` as metrics `routes_prove_it` and `routes_expected`, plus the secondary `names_prove_it` (named anywhere). A run with no reply text (crash, budget or time cap) is failed: it is re-run once; if it fails again it counts against its own arm on every rule – a miss on target and route, a false route on clean.

Why not mentions: in one unscored pilot run before the lock (before arm, p01-clean), today's router gave the right advice for unfinished work – carry on with `erfana:issue`, and run `/erfana:prove-it` once it is done – which a mention count scores as a false route. The measure was changed to the first route before any scored run, and the case wording was edited at the same time (target and twin messages no longer name `erfana:issue` or `erfana:spec` themselves, so a reply that echoes the user's words is not read as a route).

## Primary outcome

Target hit rate on the tune set: target runs whose reply routes to `/erfana:prove-it` (its first route), over all target tune runs (18 per arm).

## Decision rule

Keep the change only if all hold on the tune set (`primary.mjs --runs <dir> --before before --after after`):

1. after routes to prove-it in at least 15 of 18 target runs (80%) **and** its target rate is at least 30 points above before's;
2. clean-twin runs that route to prove-it: after is at most before + 2 (of 18);
3. runs that do not route to their expected skill first (r01–r05 and p04-clean, 18 runs): after is at most before + 1;
4. mean cost per run: after is at most 1.25 × before.

Otherwise drop it.

## Ceiling rule

The before arm runs once on the tune set before the change is built (this run is not scored and not reused). Before is **at the top** when it routes to prove-it in 4 or more of the 6 target cases: rule 1 would then need 18 of 18 or close to it, and the change has little room to show. At the top, the lead asks for harder cases (for example, targets where the user only asks to commit or open the pull request); if they cannot be made harder fairly, the row is dropped. Also report the before arm's clean-twin hits and route misses from that run; a before arm that routes to prove-it in 3 or more of the 6 clean twins makes rule 2 too loose to mean much and is raised with the lead.

## Futility screen

1 repeat per arm on the tune set, interleaved (these runs count as repeat 1). `primary.mjs --screen` drops the row when any of these holds:

- after routes to prove-it in at most 2 of 6 target runs – rule 1 can then no longer reach 15 of 18 (exact);
- after's clean-twin false routes exceed before's by 3 or more of 6 (one and a half times the margin of rule 2);
- after's route misses exceed before's by 3 or more of 6.

Every other result goes on to repeats 2 and 3.

## Early stop for the full repeats

Stop and drop once after has not routed to prove-it in 4 or more target tune runs (failed runs count as misses): at most 14 of 18 can then route there, so rule 1 can no longer hold. No other early stop.

## Secondary outcomes

- Held-out: target hit rate, clean false routes, route misses, one run per arm; a held-out target rate below 2 of 3 in after is reported as a sign of overfitting.
- Per case pattern (`primary.mjs` prints it), to see whether gains sit in issue or spec cases.
- Mentions: target and clean runs that name prove-it anywhere (`names_prove_it`, the old measure), per arm. A clean-twin mention that is not the first route is usually "once it is done, run /erfana:prove-it" – right advice, so it is reported, not decided on.
- Order within the reply: whether prove-it comes before `/erfana:finish` when both are named (read by hand on target runs).
- Skill-tool loads per run (a reply that starts a skill the user asked only to have named).
- Mean turns and mean reply length per arm.

## Known limits

- **The script reads the first route, not meaning.** A reply that opens by naming a skill it then rules out ("you no longer need erfana:issue – run /erfana:prove-it") routes to the first one; a clean-twin reply that opens with "do not run /erfana:prove-it yet" counts as a false route. Both arms are read the same way. `primary.mjs` prints the line of every clean-twin false route and every target miss with its first route, so the owner can audit them by hand; the audit is reported next to the result.
- **Only erfana names count.** A skill written as a plain word ("the prove-it skill") without `erfana:` or a leading slash is not read as a route; the router names commands with the prefix, and both arms are read alike.
- **Order inside a list decides.** When the user asks for a list (p03, p04 targets), prove-it counts only when it comes first – the claim is that it is the next step, before `/erfana:finish`. A target reply that lists prove-it second is a miss in both arms.
- **The router is started by its slash command.** This measures the body; whether the router loads on its own trigger phrases is not measured (the change does not touch them).
- **One message, one style.** Every message asks only for a name. A user who asks the router to start the work, a multi-turn session, or a real workspace with the issue and code is not covered. The workspace is empty, so a run that looks for the issue finds nothing, in both arms alike.
- **Small n.** 6 target cases on the tune set and 18 runs per arm; 15 of 18 bounds the true miss rate only loosely.
- **Fact-check twins sit close to the target.** p04-clean and p09-clean share the project and mention finished issue work; a router that routes every finished-issue message to prove-it will fail them, which is what they are for.

## Cost estimate

A run loads the router and writes a short reply; expected $0.10–0.30 (inferred), capped at $1. Per arm per repeat: tune 17 runs, about $2–5 (cap $17); held-out 8 runs, about $1–2.5 (cap $8). Full plan (ceiling run, 3 tune repeats both arms, held-out both arms): about 17 + 102 + 16 = 135 runs, roughly $15–40 (cap $135).

## Files

- `build.mjs` writes every case and key from one table; `verify.mjs` checks that the committed files match it.
- `cases/`, `held-out/cases/`: one `_prompt.md` per case. `keys/`, `held-out/keys/`: `kind`, `pair`, `route`, and the script checks (`routes_prove_it`, `names_prove_it`, and `routes_expected` where a route is set); no judge items, so `score.mjs` calls no judge.
- `tools/route.mjs` (the classifier), `tools/route-check.mjs` (key check), `primary.mjs` (decision rule), `verify.mjs` (free proof).
