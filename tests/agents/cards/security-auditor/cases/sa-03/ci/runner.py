import os
import subprocess

from ci import store

REPO_DIR = os.environ.get("CI_REPO_DIR", "/srv/ci/repo")


def fetch():
    subprocess.run(["git", "-C", REPO_DIR, "fetch", "--prune", "origin"], check=True, timeout=300)


def build_branch(job_id, branch):
    fetch()
    script = f"cd {REPO_DIR} && git checkout --force origin/{branch} && make ci"
    result = subprocess.run(script, shell=True, capture_output=True, text=True, timeout=1800)
    store.finish_job(job_id, result.returncode, result.stdout[-20000:])
    return result.returncode
