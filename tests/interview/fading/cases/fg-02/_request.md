Plan: add rate limiting to the internal admin API.

Last week a script someone left running hit /export/customers in a loop and slowed the database for everyone. Only the three internal dashboards call this API. I want a per-client limit of 60 requests a minute, counted in memory in the admin server, with a lower limit of 5 a minute on the export routes. Clients are told apart by the API key header the dashboards already send; requests without a key get the lowest limit.
