from .rules import thresholds


def events_since(conn, project_id, since):
    return conn.execute(
        "SELECT fingerprint, level, message, seen_at FROM events"
        " WHERE project_id = ? AND seen_at >= ? ORDER BY seen_at DESC",
        (project_id, since),
    ).fetchall()


def build_dashboard(conn, project_id, since):
    issues = []
    seen = []
    per_level = {}
    for e in events_since(conn, project_id, since):
        per_level[e["level"]] = per_level.get(e["level"], 0) + 1
        if e["fingerprint"] in seen:
            continue
        seen.append(e["fingerprint"])
        issues.append({"fingerprint": e["fingerprint"], "level": e["level"], "message": e["message"]})
    limits = thresholds()
    alerts = [
        f"{name}:{level}"
        for (name, level), limit in limits.items()
        if name == "noisy" and per_level.get(level, 0) > limit
    ]
    return {"issues": issues, "per_level": per_level, "alerts": alerts}
