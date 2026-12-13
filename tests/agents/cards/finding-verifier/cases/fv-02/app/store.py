from .accounts import check_password, hash_password, normalise_email, validate_signup


class UserStore:
    def __init__(self):
        self._users = {}

    def create_user(self, email, password):
        errors = validate_signup(email, password)
        if errors:
            raise ValueError(",".join(errors))
        key = normalise_email(email)
        if key in self._users:
            raise ValueError("exists")
        self._users[key] = hash_password(password)
        return key

    def login(self, email, password):
        stored = self._users.get(normalise_email(email))
        return stored is not None and check_password(password, stored)
