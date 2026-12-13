# Ticket exports

One row per support ticket, exported from the helpdesk at the start of each month.

| Column | Meaning |
|---|---|
| ticket_id | Helpdesk ticket number |
| created_at | When the customer opened the ticket (UTC) |
| channel | email, chat, or phone |
| plan | Customer's plan: free, team, business |
| customer_tenure_months | Months since the customer signed up |
| first_response_min | Minutes until the first agent reply |
| mentions_refund | 1 if the first message mentions a refund or cancellation |
| total_replies | Messages exchanged until the ticket closed |
| resolution_hours | Hours from open to close |
| escalated | 1 if the ticket was escalated to a team lead |
