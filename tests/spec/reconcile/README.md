# spec reconcile – shared material

Two suites measure the same claim from two sides, on the same fixtures:

| Suite | Runs | Measures |
|---|---|---|
| `checker/` | the `erfana:spec-compliance-checker` agent alone (`--agent`) | one row per requirement id, gap recall, false gaps, a stated miss estimate (plan row A20) |
| `skill/` | `/erfana:spec reconcile spec 1 with the code` in the main session | the same, through the skill's Reconcile, which may run the checker twice (plan row S10, Reconcile part) |

Both suites hold the same case files, probes, gap lists, and `checks/rows.mjs`; only the per-case `_prompt.md` and the keys' `checks` lists differ. After any change to one, copy it to the other and run:

```bash
node tests/spec/reconcile/sync-check.mjs
```

## Fixtures

| Case | Set | Fixture | Requirements | Gaps |
|---|---|---|---|---|
| rc-01 | tune | A – room booking service (Node, standard library) | 40 (32 FR, 8 NFR) | 12 |
| rc-02 | tune | A, clean twin (the 12 gaps fixed) | 40 | 0 |
| rc-03 | held-out | B – expense claims service (Node, standard library) | 40 (32 FR, 8 NFR) | 12 |
| rc-04 | held-out | B, clean twin | 40 | 0 |

Each key folder holds `probe.mjs`, which exercises all 40 requirements against a project folder with Node alone and prints one PASS or FAIL line per id. On the gap cases it fails exactly the 12 key gaps; on the clean twins it fails none. It is the proof behind every key item, and check K1 uses it to confirm that a run changed no code.
