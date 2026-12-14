import hashlib
import hmac
import re

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(password):
    digest = hashlib.sha256(password.encode()).hexdigest()
    return digest


def check_password(password, stored):
    candidate = hash_password(password)
    return candidate == stored


def validate_signup(email, password):
    errors = []
    if not EMAIL_RE.match(email):
        errors.append("email")
    return errors


def normalise_email(email):
    return email.strip()
