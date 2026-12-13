# Add once() to the event emitter

## Summary

The chat widget needs to run some code only the first time an event fires, for example when it first connects. Today every caller has to write a listener that removes itself, and two of them got it wrong.

## Done when

A listener can be added that runs only for the next event.

## For AI agents

### Acceptance criteria

1. Add `once(event, fn)` to `Emitter`. `fn` runs the next time `event` is emitted, with the emitted arguments, and never again.
2. `once` returns the emitter, so calls can be chained, and rejects a non-function with a `TypeError`, like `on`.
3. `off(event, fn)`, called with the same `fn` that was given to `once`, cancels it before it runs.
4. Listeners added with `once` keep their place in the call order, and `listenerCount` counts them until they run.

### Verification

npm test

### Out of scope

- Promise-based waiting for events.
- Wildcard events.
