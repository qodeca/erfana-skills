# invoice-fx

Converts invoice totals into the customer's currency. Exchange rates come from
the Ledgerline rates service run by the finance platform team.

The service needs an API token in `FX_API_TOKEN`. Production and staging get it
from the deployment secrets; ask the platform team for a personal token.
