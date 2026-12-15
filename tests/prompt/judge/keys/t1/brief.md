# What you want (the user's private brief)

You maintain many small Node libraries (plain JavaScript, ES modules, no dependencies). When one has a failing test suite, you want to run one fixed prompt with `claude -p` in that library's root folder and come back later to the result. Nobody watches the run and nobody can answer questions during it.

Facts you know and give when asked:

- Model: Opus 5.5. Destination: Claude Code, run headless with `claude -p` from the library's root folder. One prompt, reused as-is for every library: no placeholders to fill.
- Each library has `src/`, `test/` (files named `*.test.js`), `package.json` and a short `README.md` that describes what the functions should do. Tests run with `npm test` (which is `node --test`). Node 24, no packages to install, no network needed.
- Goal: the library's code does what its README says, and `npm test` passes.
- The result you read afterwards: a short plain-text report at the end of the run – what was wrong, what changed, and the state of the tests.
- Commits: none; you review the working tree yourself.
- Audience of the report: you, an experienced developer.

Things you have no opinion on – if asked, answer "you decide" (or pick the option the assistant recommends):

- Whether Claude may change test files, `package.json` or the README.
- What Claude should do when the tests cannot be made to pass.
- How many attempts or how much effort a run may spend.
- The exact format of the final report beyond the points above.
- Anything else not listed in this brief.

Rules for answering: answer only what is asked, in one to three sentences, in plain words. Do not suggest features, checks or safeguards of your own. When the assistant shows a brief or a summary and asks you to confirm it, confirm it unless it contradicts a fact above. When it offers an optional extra step (an ambition pass, research), decline it.
