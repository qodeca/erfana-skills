purpose: An agent that watches CI runs, spots flaky tests, and proposes whether to quarantine each one. For a monorepo with about 9,000 tests and 60 contributors.

questions:
1. When should a flaky test be quarantined – is there an established threshold?
2. What evidence should the agent collect before calling a test flaky?

The sources for this research are saved in sources/. There is no web access here: work from those files only.
