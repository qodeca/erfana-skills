### Added

- **New `finish-line-guard` hook refuses writes to locked tests and checks.** While a workflow
  holds a finish-line lock – a `.local/<skill>.lock` file listing the agreed tests and check files –
  the hook refuses Write, Edit, MultiEdit, and NotebookEdit (and Qwen's `write_file`, `edit`, and
  `notebook_edit`) on those paths, following symlinks, `..`, letter case, and hard links.
  `bash-safety` hands shell commands to it, so redirects, `tee`, `sed -i`, `cp`, `mv`, `ln`, `rm`,
  and `git checkout` into a locked path are refused too. Writes made from inside a program are not
  seen; the lock recipe's final fingerprint check still catches them. The draft-goal lock recipe now
  writes the lock file. Safety hooks: 7 to 8.
