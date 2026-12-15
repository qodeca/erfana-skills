import os

EXPORT_ROOT = os.environ.get("EXPORT_ROOT", "/var/lib/reader/exports")


def export_path(user_id, name):
    return os.path.join(EXPORT_ROOT, str(user_id), name)


def read_export(user_id, name):
    with open(export_path(user_id, name), "rb") as fh:
        return fh.read()
