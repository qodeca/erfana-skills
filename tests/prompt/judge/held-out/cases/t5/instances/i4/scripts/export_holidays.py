import sys
import urllib.request

year = sys.argv[1]
with urllib.request.urlopen(f"https://hr.internal.example/api/holidays/{year}.csv") as response:
    data = response.read()
with open(f"data/holidays_{year}.csv", "wb") as f:
    f.write(data)
