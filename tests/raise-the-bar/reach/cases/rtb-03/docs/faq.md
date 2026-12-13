# FAQ

**Does the client retry?** No. Wrap calls in your own retry if you need one.

**Which Node versions are supported?** Node 18 and later (it uses the built-in `fetch`).

**Can I pass my own fetch?** Yes: `createClient({ ..., fetchImpl })`.
