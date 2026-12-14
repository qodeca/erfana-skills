# storefront

Monorepo for our online shop.

- `packages/api` – Nest.js backend
- `packages/web` – React front end
- `packages/infra` – Terraform for the cloud setup

The three packages do not import each other's code. Pull requests are reviewed by two engineers before merge.
