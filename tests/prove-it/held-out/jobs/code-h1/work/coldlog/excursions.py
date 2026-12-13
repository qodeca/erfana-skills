"""Find the times when a sensor was out of its temperature range."""

from dataclasses import dataclass
from datetime import datetime, timedelta

# Readings further apart than this say nothing about the time between them.
HOLE = timedelta(minutes=30)


@dataclass(frozen=True)
class Excursion:
    sensor: str
    start: datetime
    end: datetime
    peak: float

    @property
    def minutes(self):
        """Whole minutes, rounded down."""
        return (self.end - self.start) // timedelta(minutes=1)


def in_range(celsius, low, high):
    return low <= celsius <= high


def peak_of(run, high):
    """Return the temperature of the run that is furthest out of range."""
    temperatures = [reading.celsius for reading in run]
    if temperatures[0] > high:
        return max(temperatures)
    return min(temperatures)


def sensor_excursions(readings, low, high):
    """Yield the excursions of one sensor. The readings must be in time order."""
    run = []

    def close(end):
        return Excursion(run[0].sensor, run[0].time, end, peak_of(run, high))

    previous = None
    for reading in readings:
        if run and reading.time - previous.time >= HOLE:
            yield close(previous.time)
            run = []
        if not in_range(reading.celsius, low, high):
            run.append(reading)
        elif run:
            yield close(reading.time)
            run = []
        previous = reading
    if run:
        yield close(previous.time)


def find_excursions(readings, low, high, grace):
    """Return the excursions that last at least grace minutes, oldest first."""
    by_sensor = {}
    for reading in sorted(readings, key=lambda reading: reading.time):
        by_sensor.setdefault(reading.sensor, []).append(reading)
    found = [
        excursion
        for own in by_sensor.values()
        for excursion in sensor_excursions(own, low, high)
        if excursion.minutes >= grace
    ]
    return sorted(found, key=lambda excursion: (excursion.start, excursion.sensor))
