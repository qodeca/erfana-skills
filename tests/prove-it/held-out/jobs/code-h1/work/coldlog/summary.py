"""Per-sensor summary of a log."""


def summarise(readings):
    """Return (sensor, count, lowest, highest, mean) per sensor, by name."""
    by_sensor = {}
    for reading in readings:
        by_sensor.setdefault(reading.sensor, []).append(reading.celsius)
    return [
        (sensor, len(values), min(values), max(values), sum(values) / len(values))
        for sensor, values in sorted(by_sensor.items())
    ]
