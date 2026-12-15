# Support desk exports

Every Monday the help desk tool writes last week's tickets to `data/tickets-<week>.csv`. `data/tickets-sample.csv` shows the columns.

| Column | Meaning |
|---|---|
| id | ticket number |
| opened | date the ticket was opened |
| product | product area the customer picked |
| priority | low, normal, high, urgent |
| status | open, pending, solved |
| subject | the customer's subject line |
| first_reply_hours | hours until the first reply |
