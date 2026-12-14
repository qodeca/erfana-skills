import os
import pathlib
import sys
import time

HEARTBEAT = pathlib.Path(os.environ.get("HEARTBEAT", "/tmp/worker.heartbeat"))

try:
    age = time.time() - HEARTBEAT.stat().st_mtime
except FileNotFoundError:
    sys.exit(1)
sys.exit(0 if age < 120 else 1)
