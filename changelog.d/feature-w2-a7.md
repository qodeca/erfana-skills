### Changed

- **`performance-reviewer` measures before it calls a finding high.** Every high finding now carries
  a measurement – the benchmark, profiler run, or `EXPLAIN` that settles it – and a finding nothing
  has measured is capped at medium. The agent gains a shell to run the project's own benchmarks and
  profilers, with no installs and no writes outside a scratch folder. Because it can run commands,
  `/erfana:lens-review` no longer uses it as a lens executor; performance lenses go to
  `solution-reviewer`.
