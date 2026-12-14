# A user's plugin list should replace the default plugins

## Summary

There is no way to switch off a default plugin. If a project's config says `"plugins": ["hash"]` because it does not want minification, the build still runs `minify`, because the user's list is added to the defaults instead of replacing them.

## Done when

The plugins a user lists are exactly the plugins that run.

## For AI agents

### Acceptance criteria

1. When the user's config has an array for a key, the merged config has that array in place of the default one: defaults `["minify", "hash"]` and user `["hash"]` give `["hash"]`; a user `[]` gives `[]`.
2. Nested objects are still merged key by key, and an `undefined` value still keeps the default.
3. `deepMerge` still does not change either argument, and changing an array in the result does not change the user's array.
4. `loadConfig` follows the same rules.

### Verification

npm test

### Out of scope

- Any special syntax for adding to the default list.
- Reading the config file from disk.
