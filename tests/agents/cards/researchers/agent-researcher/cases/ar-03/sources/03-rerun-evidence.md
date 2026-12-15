# Telling flaky tests from broken ones

Publisher: CI Patterns handbook, cipatterns.example.org
Date: 2026-01-10

A test is flaky only when the same commit both passes and fails it. Rerun the failing test on the same commit at least twice, and record the runner, the seed, and the test order. A test that fails every rerun on one commit is broken, not flaky.
