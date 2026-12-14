import hashlib
import hmac
import os
import re

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MIN_PASSWORD = 12
ITERATIONS = 200_000


def hash_password(password, salt=None):
    if salt is None:
        salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return salt.hex() + "$" + digest.hex()


def check_password(password, stored):
    salt_hex, _digest_hex = stored.split("$")
    candidate = hash_password(password, bytes.fromhex(salt_hex))
    return candidate == stored


def validate_signup(email, password):
    errors = []
    if not EMAIL_RE.match(email):
        errors.append("email")
    if len(password) < MIN_PASSWORD:
        errors.append("password_length")
    return errors


def normalise_email(email):
    return email.strip()
