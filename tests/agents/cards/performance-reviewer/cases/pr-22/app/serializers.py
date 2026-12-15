def post_to_dict(post):
    return {
        "id": post.id,
        "title": post.title,
        "published_at": post.published_at,
        "author": post.author["display_name"],
    }
