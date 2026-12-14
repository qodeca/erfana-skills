def tag_names(conn, ticket_id):
    rows = conn.execute(
        "SELECT t.name FROM ticket_tags tt JOIN tags t ON t.id = tt.tag_id"
        " WHERE tt.ticket_id = ? ORDER BY t.name",
        (ticket_id,),
    ).fetchall()
    return [r["name"] for r in rows]
