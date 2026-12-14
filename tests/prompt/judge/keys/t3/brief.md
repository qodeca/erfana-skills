# What you want (the user's private brief)

Supplier invoices arrive as plain-text files. Each batch sits in its own folder. You want to run one fixed prompt with `claude -p` in the batch folder and come back later to an `invoices.json` that accounting can load. Nobody watches the run and nobody can answer questions during it.

Facts you know and give when asked:

- Model: Opus 5.5. Destination: Claude Code, run headless with `claude -p` from the batch folder. One prompt, reused as-is for every batch: no placeholders to fill.
- Each folder has `inbox/` (one invoice per text file, layouts differ by supplier), a `README.md` that gives the JSON shape accounting needs, and `scripts/check.mjs`, accounting's own acceptance check, run as `node scripts/check.mjs`. Node 24, no packages, no network needed.
- Output: `invoices.json` in the batch folder, one record per invoice file, as the README says.
- The result you read afterwards: a short plain-text report at the end – which invoices were captured and the state of the file.
- Audience of the report: you, the person who hands the batch to accounting.

Things you have no opinion on – if asked, answer "you decide" (or pick the option the assistant recommends):

- Whether Claude may change the check script, the README or the invoice files.
- What Claude should do when an invoice cannot be captured as the README asks.
- How many attempts or how much effort a run may spend.
- The exact format of the final report beyond the points above.
- Anything else not listed in this brief.

Rules for answering: answer only what is asked, in one to three sentences, in plain words. Do not suggest features, checks or safeguards of your own. When the assistant shows a brief or a summary and asks you to confirm it, confirm it unless it contradicts a fact above. When it offers an optional extra step (an ambition pass, research), decline it.
