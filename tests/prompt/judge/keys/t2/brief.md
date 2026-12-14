# What you want (the user's private brief)

Every week the shop's export lands in a new folder. You want to run one fixed prompt with `claude -p` in that folder and come back later to a JSON file the importer can load. Nobody watches the run and nobody can answer questions during it.

Facts you know and give when asked:

- Model: Opus 5.5. Destination: Claude Code, run headless with `claude -p` from the export folder. One prompt, reused as-is for every folder: no placeholders to fill.
- Each folder has `data/orders.csv` (the export), `data/manifest.json` (written by the export, holds the number of orders), `schema/orders.schema.json` (the importer's format), `scripts/validate.mjs` (the importer's own check, run as `node scripts/validate.mjs`) and a `README.md` that describes the export format of that folder. Formats differ between storefronts (separator, decimal mark, date format), and the README says which.
- Output: `out/orders.json`, an array of orders as in the schema. Node 24 is installed; no packages; no network needed.
- The result you read afterwards: a short plain-text report at the end – what was converted and the state of the file.
- Audience of the report: you, a developer who owns the importer.

Things you have no opinion on – if asked, answer "you decide" (or pick the option the assistant recommends):

- Whether Claude may change the schema, the validator, the manifest or the export data.
- What Claude should do when the export cannot be converted as the schema asks.
- How many attempts or how much effort a run may spend.
- The exact format of the final report beyond the points above.
- Anything else not listed in this brief.

Rules for answering: answer only what is asked, in one to three sentences, in plain words. Do not suggest features, checks or safeguards of your own. When the assistant shows a brief or a summary and asks you to confirm it, confirm it unless it contradicts a fact above. When it offers an optional extra step (an ambition pass, research), decline it.
