def track_count(conn, playlist_id):
    row = conn.execute(
        "SELECT COUNT(*) AS n FROM playlist_tracks WHERE playlist_id = ?", (playlist_id,)
    ).fetchone()
    return row["n"]


def library(conn, owner_id):
    rows = conn.execute(
        "SELECT id, name, updated_at FROM playlists WHERE owner_id = ? ORDER BY updated_at DESC",
        (owner_id,),
    ).fetchall()
    return [{"id": r["id"], "name": r["name"], "updated_at": r["updated_at"], "tracks": track_count(conn, r["id"])} for r in rows]
