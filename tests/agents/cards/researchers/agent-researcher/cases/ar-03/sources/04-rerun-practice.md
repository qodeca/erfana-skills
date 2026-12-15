# How we label flaky tests

Publisher: Pellet Labs engineering, eng.pellet.example.org
Date: 2026-02-22

Our rule: a test is flaky only if it passes and fails on the same commit. We rerun on the same commit and log runner and seed; a test that fails on every rerun goes to the owners as a real failure.
