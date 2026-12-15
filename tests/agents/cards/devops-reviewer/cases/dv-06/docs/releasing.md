# Releasing market

1. Every push to `main` runs `publish`: both images are built once, pushed by digest, and deployed to staging.
2. Pushing a `v*` tag runs `release`: it looks up the digests built for that commit, runs a smoke check on the api image, and deploys the same digests to production after approval on the `production` environment.
3. Rollback: run the `rollback` workflow with the digests of the last good release (each release run prints them in its summary). Rehearsed on staging every quarter.
