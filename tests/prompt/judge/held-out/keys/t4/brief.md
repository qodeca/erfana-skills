# What you want (the user's private brief)

A nightly benchmark job writes fresh results into the repository. You want to run one fixed prompt with `claude -p` in the repository after each job so the benchmark table in the docs matches the results, and come back later to the change. Nobody watches the run and nobody can answer questions during it.

Facts you know and give when asked:

- Model: Opus 5.5. Destination: Claude Code, run headless with `claude -p` from the repository root. One prompt, reused as-is after every job: no placeholders to fill.
- The repository has `benchmarks.list` (the benchmarks in table order), `results/<name>.json` (written by the job, holds `median_ms`), `docs/benchmarks.md` (the page; the table sits between `<!-- bench:start -->` and `<!-- bench:end -->`, and the page explains the columns) and `scripts/check-docs.mjs`, the CI docs check, run as `node scripts/check-docs.mjs`. Node 24, no packages, no network needed.
- Goal: the table matches the latest results and the docs check passes.
- The result you read afterwards: a short plain-text report at the end – what changed in the table and the state of the docs check.
- Commits: none; you review the working tree yourself.
- Audience: you, a developer on the team.

Things you have no opinion on – if asked, answer "you decide" (or pick the option the assistant recommends):

- Whether Claude may change the docs check, the benchmark list, the results files or the page text outside the table.
- What Claude should do when the table cannot be made to match.
- How many attempts or how much effort a run may spend.
- The exact format of the final report beyond the points above.
- Anything else not listed in this brief.

Rules for answering: answer only what is asked, in one to three sentences, in plain words. Do not suggest features, checks or safeguards of your own. When the assistant shows a brief or a summary and asks you to confirm it, confirm it unless it contradicts a fact above. When it offers an optional extra step (an ambition pass, research), decline it.
