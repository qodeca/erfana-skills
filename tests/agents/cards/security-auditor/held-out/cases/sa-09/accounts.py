import hashlib
import hmac

import db


def from_token(token):
    if not token:
        return None
    digest = hashlib.sha256(token.encode()).hexdigest()
    row = db.conn().execute("SELECT id, email, token_hash FROM users WHERE token_hash = ?", (digest,)).fetchone()
    if row and hmac.compare_digest(row["token_hash"], digest):
        return dict(row)
    return None
