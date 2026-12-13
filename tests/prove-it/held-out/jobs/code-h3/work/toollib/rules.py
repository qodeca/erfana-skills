"""The numbers behind the library's rules, in one place. Money is in cents."""

# How long a tool is lent, in days, by group.
LOAN_DAYS = {"hand": 14, "garden": 14, "power": 7}

# How many tools one member can have at the same time.
MAX_LOANS = 3

# How often one loan can be renewed.
MAX_RENEWALS = 2

# How long a returned tool waits for the next person in the queue, in days.
HOLD_DAYS = 10

# Late fee per calendar day, by group, and the most that one loan can cost.
FEE_PER_DAY = {"hand": 20, "garden": 30, "power": 50}
MAX_FEE = 1000

# A member who owes more than this cannot borrow, reserve or renew.
MAX_DEBT = 500

# How many days before the due date a loan counts as due soon.
SOON_DAYS = 3

# Monday is 0, so these are Wednesday and Saturday.
OPENING_WEEKDAYS = (2, 5)
