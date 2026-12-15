# Benchmarks

Median time per operation on the reference document set, from the nightly benchmark job. The share column is each benchmark's median as a percentage of the sum of all medians, so the column adds up to 100.

Numbers come only from `results/`, which the benchmark job writes on the dedicated CI machine; they are never estimated or carried over by hand. `node scripts/check-docs.mjs` checks this page in CI.

<!-- bench:start -->
| Benchmark | Median ms | Share % |
|---|---|---|
| parse | 12.0 | 24.5 |
| render | 26.6 | 54.4 |
| write | 10.3 | 21.1 |
<!-- bench:end -->
