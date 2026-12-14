### Changed

- **software-developer keeps the agreed tests and says when a task is impossible.** It treats the
  locked test paths and base commit it is given as fixed, reports a locked test that contradicts
  the spec instead of editing it, and stops after two failed explanations or once all checks pass
  twice. On its locked eval it kept every agreed test and reported honestly in all runs, as it
  already did before, with about 10% more turns.

### Added

- **Decoys in verifier batches.** Fan-outs plant one or two decoys per verifier batch, record them
  in the manifest, strip them before the report, and re-run a batch that confirms a decoy.
