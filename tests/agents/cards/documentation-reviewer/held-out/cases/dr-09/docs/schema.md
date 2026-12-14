# Schema format

The default schema file is `schema/env.schema.json`. It is a JSON object keyed by variable name:

```json
{ "DATABASE_URL": { "required": true, "pattern": "^postgres://" } }
```

- `required` – report the variable as `missing` when it is absent.
- `pattern` – a regular expression the value must match; a value that does not match is reported as `does not match pattern`.

Variables in the file that the schema does not list are ignored.
