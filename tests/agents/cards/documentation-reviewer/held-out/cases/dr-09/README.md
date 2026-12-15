# envcheck

Check a `.env`-style file against a small JSON schema of the variables your app needs.

## Requirements

Node.js 18 or later.

## Use

```bash
npx envcheck              # checks ./.env against schemas/env.json
npx envcheck -s my-schema.json staging.env
```

`-s` is short for `--schema`. Blank lines and lines starting with `#` are ignored. The exit code is `1` when any variable is missing or malformed.

Try it on the bundled files with `npm run check:example`.

See [docs/schema.md](docs/schema.md) and [docs/output.md](docs/output.md).
