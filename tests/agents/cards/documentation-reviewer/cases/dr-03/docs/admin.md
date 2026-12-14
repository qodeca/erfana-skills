# Admin console

The admin console is a separate package in `packages/admin/` with its own `package.json`. Build it from the repository root with:

```bash
npm --prefix packages/admin run build
```

The build reads `src/index.html` (relative to `packages/admin/`) and writes `packages/admin/dist/index.html`. Serve that folder from any static host.
