LEVELS = ("debug", "info", "warning", "error")

LEVEL_FACTOR = {"debug": 8.0, "info": 4.0, "warning": 1.5, "error": 1.0}

ALERT_RULES = (
    {"name": "spike", "base": 50},
    {"name": "new_issue", "base": 1},
    {"name": "regression", "base": 1},
    {"name": "noisy", "base": 200},
    {"name": "slow", "base": 20},
)


def thresholds():
    table = {}
    for rule in ALERT_RULES:
        for level in LEVELS:
            table[(rule["name"], level)] = rule["base"] * LEVEL_FACTOR[level]
    return table
