import repo


def current_user(sid):
    if not sid:
        return None
    return repo.user_for_session(sid)
