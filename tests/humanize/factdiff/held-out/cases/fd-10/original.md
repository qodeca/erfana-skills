# Upgrading to ledgerctl 4.0

We are excited to share that ledgerctl 4.0 is here, bringing a host of powerful enhancements designed to elevate your workflow to the next level. This guide walks you through everything you need to know to upgrade smoothly and confidently.

Version 4.0 was released on 12 January 2026 and requires Node.js 20.11 or later. Support for version 3.x will end on 30 June 2026; after that date, security fixes will only be provided for 4.x. The upgrade takes about 15 minutes for a typical project.

First, install the new version with `npm install -g ledgerctl@4.0.2`. Next, run `ledgerctl migrate --check` to list the configuration keys that need to change. It is important to note that the `accounts.yaml` file has been renamed to `ledger.config.yaml`, and the old name is no longer read.

Three options have been removed: `--legacy-dates`, `--no-color`, and `--sync-all`. The `--no-color` option is replaced by the standard `NO_COLOR` environment variable. The default batch size for imports has increased from 200 to 1,000 records, which in our tests made imports of 50,000 records about 3.5 times faster.

The request timeout is now set with the `LEDGER_TIMEOUT_MS` environment variable and defaults to 30,000 milliseconds. If your CI pipelines set the old `--timeout` flag, they will fail with exit code 64 until you update them.

Additionally, the maintainers, led by Oskar Lindqvist and Fatima Haddad, have published a full changelog at https://ledgerctl.example.dev/changelog/4.0. Questions can be asked in the project's discussion forum, where the team typically replies within two working days.

In summary, ledgerctl 4.0 represents a significant leap forward, empowering developers to build faster, cleaner, and more reliable financial tooling.
