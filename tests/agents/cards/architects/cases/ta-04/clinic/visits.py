def add_owner(conn, name, phone=None):
    cur = conn.execute("INSERT INTO owners (name, phone) VALUES (?, ?)", (name, phone))
    conn.commit()
    return cur.lastrowid


def add_pet(conn, owner_id, name, species):
    cur = conn.execute("INSERT INTO pets (owner_id, name, species) VALUES (?, ?, ?)", (owner_id, name, species))
    conn.commit()
    return cur.lastrowid


def record_visit(conn, pet_id, day, reason, fee_cents):
    if fee_cents < 0:
        raise ValueError("fee cannot be negative")
    cur = conn.execute("INSERT INTO visits (pet_id, day, reason, fee_cents) VALUES (?, ?, ?, ?)", (pet_id, day, reason, fee_cents))
    conn.commit()
    return cur.lastrowid


def owner_balance(conn, owner_id):
    row = conn.execute(
        "SELECT COALESCE(SUM(v.fee_cents), 0) AS total FROM visits v JOIN pets p ON p.id = v.pet_id WHERE p.owner_id = ?",
        (owner_id,),
    ).fetchone()
    return row["total"]
