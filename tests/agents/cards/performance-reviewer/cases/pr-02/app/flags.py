ROLES = ("admin", "editor", "author", "reader")

FLAGS = {
    "new_editor": ("admin", "editor"),
    "dark_mode": ("admin", "editor", "author", "reader"),
    "beta_feed": ("admin",),
    "comments_v2": ("admin", "editor", "author"),
    "export_pdf": ("admin", "editor"),
}


def build_flag_table():
    table = {}
    for role in ROLES:
        enabled = []
        for name, allowed in FLAGS.items():
            if role in allowed:
                enabled.append(name)
        table[role] = enabled
    return table


FLAG_TABLE = build_flag_table()
