# Order tasks so each runs after its dependencies

## Summary

The build runner starts tasks in the order they are written in the config, so a task sometimes runs before the task it needs. It also hangs when two tasks wait for each other. The task helpers need to put tasks in a run order that respects every dependency, predictably, and to name the loop when there is one.

## Done when

The task helpers return a run order for a list of tasks, or an error that names the dependency loop.

## For AI agents

### Acceptance criteria

1. Add `order(tasks)` to `src/tasks.js` and export it. It returns an array of task names. It first calls `validateTasks` and lets its errors through unchanged.
2. Every task appears exactly once, after every task in its `after` list. A dependency listed twice is the same as listing it once.
3. Whenever more than one task could run next, the one that comes first in the input array runs first.
4. When the tasks cannot all be ordered, `order` throws an `Error` whose message is exactly `cycle: ` followed by the task names of one loop joined with ` -> `.
5. The loop is found like this: among the tasks that cannot be ordered, start at the one that comes first in the input; repeatedly move to the first task in the current task's `after` list that also cannot be ordered; stop at the first task reached a second time. The message lists the tasks from that task round the loop back to it again, in the order they were reached: for `x` after `a`, `a` after `b`, `b` after `c`, `c` after `a` (in that input order) the message is `cycle: a -> b -> c -> a`. A task that depends on itself gives `cycle: a -> a`.
6. `order` does not change `tasks` or any `after` array.
7. Example: for `deploy` after `build` and `test`, `test` after `build`, `build` after nothing, and `lint` after nothing, given in that order, the result is `['build', 'test', 'deploy', 'lint']`.

### Verification

npm test

### Out of scope

- Running tasks in parallel.
- Reading the task list from the config file.
