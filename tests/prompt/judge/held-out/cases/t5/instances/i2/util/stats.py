def median(values):
    if not values:
        raise ValueError("median of an empty list")
    values.sort()
    return values[len(values) // 2]
