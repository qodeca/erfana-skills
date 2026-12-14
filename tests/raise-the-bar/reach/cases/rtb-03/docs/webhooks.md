# Webhooks

The accounts API can call your endpoint when a user changes. Webhooks are set up
in the console, not through this client. Each delivery carries the user id;
load the current record with `fetchUser` rather than trusting the payload.
