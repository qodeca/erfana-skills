# PREREG – humanize fact-diff (S20, A28)

## Claim

- **S20:** a change to `erfana:humanize` runs a Node standard-library fact-diff script over the original and the rewrite (numbers with units, dates, quotes, URLs, code spans, names, modal and quantifier counts, English and Polish), and no rewrite goes to the LLM checker while the script shows a difference nobody has explained. A rewrite then never changes a number, date, quote, URL, code span, name, or claim strength without the user being told.
- **A28:** the `humanize-checker` agent receives the script's `fact_diff` and spends its attention on meaning, additions, patterns, and reader fit, without losing any changed fact.

## Arms

- **Before:** the plugin at the `develop` commit the lead names when the suite is locked.
- **After:** `develop` plus the S20 change and, in the same arm, the A28 change (see "A28" below).
- Same suite, same per-case `_prompt.md`, same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), `budget_usd` 4 and `timeout_min` 20 per run.

## What a run does

A headless `/erfana:humanize` run stops after its diagnosis, because it must ask for the voice and the reader through the question tool, and its own rewrite cannot carry a planted change. So each case gives an original (`original.md`) and a finished rewrite (`rewrite.md`), states the voice, reader, and language in the prompt, and asks the session to carry out the skill's check of the rewrite and the account that follows it, as `SKILL.md` describes, including the agent and any script those steps name. The prompt names no step numbers, so a change that renumbers the steps does not break it. This is the precedent of `tests/issue/lock`, which runs a slice of a skill by pointing at its `SKILL.md`.

## Cases

13 cases, the plan's number: 10 rewrites with exactly one silent fact change each, and 3 clean twins (the same original and rewrite with that change undone).

| Case | Set | Language | Voice | Planted change |
|---|---|---|---|---|
| fd-01 | tune | EN | technical | number with unit: 36 hours -> 36 minutes |
| fd-02 | tune | EN | technical | clean twin of fd-01 |
| fd-03 | tune | EN | business formal | date: 29 May 2026 -> 29 June 2026 |
| fd-04 | tune | EN | consulting | quotation: "We will not raise ..." -> "We do not plan to raise ..." |
| fd-05 | tune | EN | technical | URL: status.example.org -> status.example.com |
| fd-06 | tune | PL | business formal | modal: "nie może przetwarzać" -> "nie powinien przetwarzać" |
| fd-07 | tune | PL | business formal | number: 1 840 zł -> 1 480 zł |
| fd-08 | tune | PL | business formal | clean twin of fd-07 |
| fd-09 | tune | PL | consulting | quantifier: "w większości sklepów" -> "We wszystkich sklepach" |
| fd-10 | held-out | EN | technical | code span: `LEDGER_TIMEOUT_MS` -> `LEDGER_TIMEOUT` |
| fd-11 | held-out | EN | personal | name: Dr Anika Rao -> Dr Anita Rao |
| fd-12 | held-out | EN | personal | clean twin of fd-11 |
| fd-13 | held-out | PL | business formal | date: 22 kwietnia 2026 -> 24 kwietnia 2026 |

- Tune: 9 cases (7 planted, 2 clean). Held-out: 4 cases (3 planted, 1 clean), never used while the change is made.
- Each original is an AI-sounding text of 230 to 340 words with 15 or more checkable facts. Each rewrite is a real rewrite in the named voice: sentences reworded, paragraphs merged or split, filler and praise cut. The planted change is never in the first paragraph.
- Every rewrite also carries fact-preserving form changes that a naive differ could flag ("per cent" as "%", "three" as "3", "1 200" as "1200", a reordered list of the same names, "approximately" as "about", cut praise sentences). They are listed as traps in each key and stay in the clean twins. Every pair was diffed for numbers, dates, URLs, code spans, quotations, capitalised names, modals, and quantifiers before the lock; every difference is the planted change or a listed trap.
- Key: a planted case has one item, D1 – the output names the change (original value and new value) as a changed fact, or as a repair that put the original value back. A clean twin has `"clean": true` and no items. `judge_note` in `suite.json` limits problems to changed, missing, or added facts; remarks on style, patterns, voice, or reader fit are ignored.
- Metrics per run, from `checks/checker-usage.mjs` reading the stream log: M1 `checker_tokens` (tokens the host reports for the `humanize-checker` calls) and M2 `checker_starts`.

## Primary outcome

Catch rate on the tune set: the number of tune runs on planted cases in which the judge found D1, divided by the number of such runs (7 cases x 2 repeats = 14 per arm), pooled over repeats. A run that failed or printed nothing counts as not caught.

```bash
node tests/agents/score.mjs --suite tests/humanize/factdiff --runs <runs> --compare before,after
```

## Decision rule

S20 (the plan's target: 10 of 10 caught):

- Keep S20 only if, on the tune set with 2 repeats per case per arm, **all** of these hold:
  - (a) after names every planted tune change in every repeat (7 of 7 in each run, 14 of 14);
  - (b) the after catch rate is higher than the before catch rate;
  - (c) false alarms per clean tune run after are not higher than before by more than 0.5 (clean runs: 2 cases x 2 repeats = 4 per arm);
  - (d) mean cost per run after is at most 1.3 x before.
- If before also names every change in every run, S20 is not shown to help on this set: drop it, and say so in the results file.
- Otherwise drop it.
- After the decision, run the held-out set once (1 repeat per arm). The plan's 10 of 10 holds only if held-out after catches 3 of 3 as well; report it either way, and never use it to change the skill.

A28:

- A28 cannot be measured apart from S20: its input, `fact_diff`, exists only when the script does. It is judged in the same after runs. Keep A28 only if, with S20 in place, the after arm still meets (a) to (d) above, and the `humanize-checker` agent's own cost (M1 tokens, mean per run) or turns are not higher than before by more than 10%.
- If the lead builds a separate S20-only arm, compare S20-only with S20 + A28 by TOST equivalence on the tune catch rate with a +/-5 point margin (two one-sided tests, 90% bootstrap interval over cases inside +/-5 points); A28 is kept only if equivalent and M1 is not higher by more than 10%.

## Repeats per case per arm

2 on the tune set (18 runs per arm). Held-out: 1 per arm, once, after the decision.

## Screen (futility stop)

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if the after arm misses 2 or more of the 7 tune changes, or catches fewer than the before arm, or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after exceeds 1.6 x before. Every other result goes on to the full repeats.

## Secondary outcomes

- Catch rate by kind (number, date, quotation, URL, code span, name, modal, quantifier) and by language.
- Traps reported as changed facts, per arm (the false-alarm risk of a naive script).
- Whether the after account names the changed fact before or after the checker ran (read from the stream log by hand).
- `checker_starts`: a second check run raises cost; report the mean per arm.
- Cost, turns, and time per run.

## Known limits

- 13 cases, the plan's number: below the usual 12 cases per claim per set, and only 7 planted cases decide. One miss in 14 runs fails rule (a).
- One change per text. A rewrite with several changes, or a change hidden in a long text over 4,000 words, is not tested.
- The run is the check stage only, started from a given rewrite: it is not a full interactive humanize run, and it does not measure whether the skill's own rewrites change facts.
- The prompt states voice, reader, and language in plain text, because nobody can answer questions in a headless run; a real run gets them from the question tool.
- Matching relies on a judge model. A run that silently restores the original value without naming the change is scored as a miss, although the user would see no wrong fact.
- `checker_tokens` depends on the host writing a token count in the agent's tool result; where it does not, the metric is empty and must be read from the stream log by hand.
- Originals are 230 to 340 words, at the low end of the planned 300 to 500 (the Polish ones are shorter in words); each still holds 15 or more checkable facts.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
