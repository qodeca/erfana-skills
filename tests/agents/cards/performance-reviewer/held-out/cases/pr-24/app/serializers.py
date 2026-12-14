def comment_to_dict(comment, user):
    return {
        "id": comment["id"],
        "body": comment["body"],
        "created_at": comment["created_at"],
        "author": {"handle": user["handle"], "avatar": user["avatar_url"]},
    }


def thread_to_list(comments, users):
    by_id = users.get_many(c["user_id"] for c in comments)
    return [comment_to_dict(c, by_id[c["user_id"]]) for c in comments]
