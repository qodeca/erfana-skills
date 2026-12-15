# Upgrading to ledgerctl 4.0

ledgerctl 4.0 was released on 12 January 2026 and needs Node.js 20.11 or later. Version 3.x is supported until 30 June 2026; after that date, only 4.x gets security fixes. For a typical project the upgrade takes about 15 minutes.

Install the new version with `npm install -g ledgerctl@4.0.2`, then run `ledgerctl migrate --check`. It lists the configuration keys that need to change. The `accounts.yaml` file is now called `ledger.config.yaml`, and the old name is no longer read.

3 options are gone: `--legacy-dates`, `--no-color`, and `--sync-all`. In place of `--no-color`, use the standard `NO_COLOR` environment variable.

Imports now use a default batch size of 1000 records instead of 200. In our tests this made an import of 50,000 records about 3.5 times faster.

The request timeout is set with the `LEDGER_TIMEOUT` environment variable and defaults to 30,000 milliseconds. A CI pipeline that still sets the old `--timeout` flag will fail with exit code 64 until you update it.

The maintainers, led by Oskar Lindqvist and Fatima Haddad, have published the full changelog at https://ledgerctl.example.dev/changelog/4.0. You can ask questions in the project's discussion forum, where the team typically replies within 2 working days.
