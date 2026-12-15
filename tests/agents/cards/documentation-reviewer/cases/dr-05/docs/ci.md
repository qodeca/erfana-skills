# Running mdlinks in CI

The repository checks its own docs with:

```bash
npm run check:docs
```

That script runs `node bin/mdlinks.js docs README.md`.

## Large repositories

mdlinks stops with exit code `2` after 5,000 Markdown files, so a runaway glob cannot stall the job. Raise the limit with the `MDLINKS_FILE_LIMIT` environment variable, for example:

```bash
MDLINKS_FILE_LIMIT=20000 npx mdlinks .
```

## Reading the result

Each broken link prints as `path:line  href`. With `--json` you get objects with `file`, `line`, and `href` keys, which are easy to turn into annotations.
