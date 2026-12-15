import re

ABBREVIATIONS = {"st": "Street", "rd": "Road", "ave": "Avenue"}


def normalise(address):
    print("normalising", address)
    parts = [p.strip() for p in address.split(",") if p.strip()]
    if len(parts) < 2:
        print("WARN: too few parts:", address)
        raise ValueError("address needs a street and a town")
    street = re.sub(r"\b(st|rd|ave)\b\.?", lambda m: ABBREVIATIONS[m.group(1).lower()], parts[0], flags=re.I)
    return {"street": street.title(), "town": parts[1].title()}
