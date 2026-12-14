from ci import store


def list_jobs(headers, body, query):
    try:
        limit = min(max(int(query.get("limit", ["20"])[0]), 1), 100)
    except ValueError:
        return 400, {"error": "limit must be a number"}
    return 200, store.recent(limit)


def job_detail(headers, body, query):
    job_id = query.get("id", [""])[0]
    job = store.get(job_id)
    if job is None:
        return 404, {"error": "not found"}
    return 200, job
