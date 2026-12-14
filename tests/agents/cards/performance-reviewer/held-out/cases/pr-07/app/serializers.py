def comment_to_dict(comment, users):
    user = users.get(comment["user_id"])
    return {
        "id": comment["id"],
        "body": comment["body"],
        "created_at": comment["created_at"],
        "author": {"handle": user["handle"], "avatar": user["avatar_url"]},
    }


def thread_to_list(comments, users):
    return [comment_to_dict(c, users) for c in comments]
