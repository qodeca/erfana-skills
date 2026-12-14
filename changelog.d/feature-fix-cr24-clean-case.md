### Fixed

- **The code-reviewer grader card's clean case no longer punishes a correct review.** In held-out
  cases `cr-24` and its twin `cr-16`, an invalid image now gets a "not a valid image" reply instead
  of crashing the upload; the owner audit in `tests/agents/AUDIT.md` found 19 of 20 keys right.
