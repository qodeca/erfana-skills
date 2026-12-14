# Unsubscribing and one-time listeners

Modules cannot unsubscribe from the bus, so listeners leak. Extend `Emitter` in
`src/emitter.js`:

- `on(event, fn)` returns a function that removes that registration.
- `off(event, fn)` removes one registration of `fn` for `event` (the earliest one,
  if `fn` was added more than once). Removing something that is not registered
  does nothing.
- `once(event, fn)` registers `fn` to run at most once. `off(event, fn)` with the
  same `fn` also removes a pending `once` registration.
- `emit(event, ...args)` returns `true` if the event had listeners, otherwise `false`.

Fix a bug at the same time: a listener that adds or removes listeners while an event
is being emitted changes who is called during that same emit. The listeners called
by an `emit` must be exactly those registered when it started - except that a
listener removed during the emit, before its turn, is not called.
