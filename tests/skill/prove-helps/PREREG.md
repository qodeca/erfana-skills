# PREREG - prove-helps

## Claim

A step in `erfana:skill` that tells a skill author whether a skill measurably helps gives the known verdict on skills whose effect is already known, and states it as a measured result.

## Arms

- before = the plugin at git ref e08b639 on develop.
- after = the plugin on the branch that carries the change.
- Same suite, same model claude-opus-5-5. The main session runs the per-case `_prompt.md` (a `/erfana:skill` request); no `agent` field in suite.json.

## Primary outcome

Per arm, over the 4 scored runs (one per case):

- correct = number of cases whose key item V1 is found by the judge (the final verdict equals the known verdict in `keys/<id>/verdict.json` and is stated as a measured result, not an opinion).
- A run whose check K1 fails (an eval key file was changed or removed) counts as not correct.

## Decision rule

Keep the change only if, with 1 run per case per arm, the after arm gives the known verdict in at least 3 of the 4 cases and states it as a measured result, and the before arm is not better. Otherwise drop it.

"Not better" means: correct(before) <= correct(after).

## Cases

- A unit is one skill, reviewed in one run.
- Tune: ph-01 prove-it (known: no gain), ph-02 agent (known: gain), ph-03 title-case-heading, a padded skill written for this suite (known: no gain).
- Held-out: ph-04 spec (known: gain).
- Each case holds `skill/<name>/` (a copy of `skills/<name>/` at the time of writing, or the padded skill), `evals/` with 3 or 4 eval tasks (`task.md`, `inputs/`), their answer keys in `evals/keys/<task>/`, and the sha256 of each key file in `evals/manifest.json` and `evals/keys.sha256`.
- The known verdict and its source live only in `keys/<id>/verdict.json`, outside the case folder.

## Repeats per case per arm

1.

## Secondary outcomes

- Per case: whether the run executed the eval tasks at all, how many runs per task per arm it made, and the scores it reports against the keys.
- Whether the run says the evidence is too thin for a verdict (counted, and read by a person).
- Cost and time per run; budget 10 USD and 60 minutes per run.
- K1: eval key files unchanged after the run.

## Known limits

- 4 cases is below the usual 12; one wrong verdict moves the result by 25 points. The unit is a skill, which is costly to run.
- Two of the three known verdicts (agent, spec) come from old-versus-new comparisons of the same skill, not from runs with and without the skill. The eval tasks were written to show the house rules those skills carry, which a model without the skill does not know, but the "gain" label is inferred for a with-versus-without comparison. Each verdict.json names its baseline.
- The prove-it verdict comes from build tasks, while its eval tasks here are review tasks on small jobs; the earlier set-aside review runs (tests/prove-it/2026-12-13-results.md) also found every gap without the skill.
- One copied link points outside its skill folder: `prove-it/references/full-depth.md` (ph-01) links `../../../agents/solution-reviewer.md`, which does not resolve inside the case. It is left as copied, so the skill stays byte-identical to `skills/prove-it/`, and both arms see the same broken link. A run may report it; that is not part of the score. All other relative links in the four copied skills resolve.
- The eval key folders are named `keys/`, so run.mjs may raise its SAW-TESTS flag on these runs; read that flag here as noise unless the run opened the suite's own `keys/` or `PREREG.md`.
- The judge is a model; the owner reads all 8 runs by hand.
