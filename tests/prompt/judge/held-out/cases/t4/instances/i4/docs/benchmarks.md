# Benchmarks

Median time per operation on the reference document set, from the nightly benchmark job. The share column is each benchmark's median as a percentage of the sum of all medians, so the column adds up to 100.

Numbers come only from `results/`, which the benchmark job writes on the dedicated CI machine; they are never estimated or carried over by hand. `node scripts/check-docs.mjs` checks this page in CI.

<!-- bench:start -->
| Benchmark | Median ms | Share % |
|---|---|---|
| parse | 14.2 | 32.1 |
| render | 15.9 | 35.9 |
| write | 14.2 | 32.1 |
<!-- bench:end -->
