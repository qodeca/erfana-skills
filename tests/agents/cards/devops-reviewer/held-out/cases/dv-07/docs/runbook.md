# billing-api runbook

## Deploys

Every push to `main` runs the `deploy` workflow: tests, one image build pushed by digest, staging, then production. Production waits for a reviewer on the `production` environment. Each deploy job writes the deployed digest to the run summary.

## Rollback

Run the `rollback` workflow with the digest of the last good deploy (from an earlier run summary). It redeploys that exact image to production through the same approval. We rehearse it on staging once a quarter.
