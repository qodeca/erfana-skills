### Changed

- **`cut-waste` credits a rule only when its signal beat noise and the controls.** The comparison now gives
  each metric a 95% interval from redrawing whole sessions at random and says "within noise" when it covers zero,
  and the last run's top signals that no change targets act as controls against regression to the mean
  (`--target`). The ledger gives each change a stable id and a target, is edited entry by entry and
  never regenerated, and keeps a new change only once its target is credited or the owner gives a reason.

### Added

- **`cut-waste` writes a habit record.** `--habits` counts, per `facts` pattern, in how many of the
  user's last five sessions they gave that fact – labels and counts only – for interview skills to read.
