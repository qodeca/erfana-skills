# Merge configuration layers

`loadConfig(env)` in `src/load.js` uses `Object.assign`, so a nested key in the
environment file wipes out the whole nested object from the default file.

Add `deepMerge(base, override)` to `src/merge.js` and use it in `loadConfig`.

- Plain objects are merged key by key, recursively.
- For any other value, the value from `override` wins when the key is present.
- Neither input is changed; the result shares no objects or arrays with the inputs.
