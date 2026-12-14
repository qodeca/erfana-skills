import hashlib
import hmac
import json
import os

from ci import runner, store

SECRET = os.environ.get("WEBHOOK_SECRET", "").encode()


def _signed(headers, body):
    if not SECRET:
        return False
    expected = "sha256=" + hmac.new(SECRET, body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(headers.get("X-Hub-Signature-256", ""), expected)


def on_event(headers, body, query):
    if not _signed(headers, body):
        return 401, {"error": "bad signature"}
    kind = headers.get("X-GitHub-Event", "")
    event = json.loads(body)
    if kind == "ping":
        return 200, {"ok": True}
    if kind == "pull_request" and event.get("action") in ("opened", "synchronize"):
        pr = event["pull_request"]
        job_id = store.create_job(pr["number"], pr["head"]["sha"])
        runner.build_branch(job_id, pr["head"]["ref"])
        return 202, {"job": job_id}
    return 202, {"ignored": kind}
