# fleet-license

License checks for the on-premise edition of the fleet tracker.

License tokens are issued by the sales back office and signed with HMAC-SHA256.
The signing secret is provided to production hosts as `LICENSE_SIGNING_SECRET`
by the operations team and must never be committed.
