#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'media' 'tests'
: > 'media/__init__.py'
cat > 'media/uploads.py' <<'EOF'
import os

MEDIA_ROOT = os.environ.get("MEDIA_ROOT", "/var/media")
ALLOWED_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp"}
MAX_BYTES = 10 * 1024 * 1024


class UploadError(Exception):
    pass


def save_upload(filename, data, root=MEDIA_ROOT):
    """Store an uploaded image under its original name and return the path."""
    name = os.path.basename(filename)
    ext = os.path.splitext(name)[1].lower()
    if not name or ext not in ALLOWED_EXT:
        raise UploadError("only image files are accepted")
    if len(data) > MAX_BYTES:
        raise UploadError("file is larger than 10 MB")
    path = os.path.join(root, "originals", name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(data)
    return path
EOF
: > 'tests/__init__.py'
cat > 'tests/test_uploads.py' <<'EOF'
import os
import tempfile
import unittest

from media.uploads import UploadError, save_upload


class UploadTest(unittest.TestCase):
    def test_saves_image(self):
        with tempfile.TemporaryDirectory() as root:
            path = save_upload("cat.png", b"\x89PNG", root=root)
            self.assertTrue(os.path.exists(path))

    def test_strips_directories(self):
        with tempfile.TemporaryDirectory() as root:
            path = save_upload("../../etc/cat.png", b"\x89PNG", root=root)
            self.assertEqual(os.path.dirname(path), os.path.join(root, "originals"))

    def test_rejects_other_types(self):
        with self.assertRaises(UploadError):
            save_upload("run.sh", b"#!/bin/sh")


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-21T10:00:00Z' GIT_COMMITTER_DATE='2026-07-21T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Media uploads for the CMS'
mkdir -p 'media'
cat > 'media/thumbs.py' <<'EOF'
import os
import shlex
import subprocess

from media.uploads import MEDIA_ROOT

THUMB_SIZE = "200x200"


def make_thumbnail(original_path, root=MEDIA_ROOT):
    """Write a 200x200 thumbnail next to the originals and return its path."""
    name = os.path.basename(original_path)
    thumb_path = os.path.join(root, "thumbs", name)
    os.makedirs(os.path.dirname(thumb_path), exist_ok=True)
    subprocess.run(
        f'convert "{original_path}" -thumbnail {THUMB_SIZE} "{thumb_path}"',
        shell=True,
        check=True,
        timeout=30,
    )
    return thumb_path


def storage_used_kb(root=MEDIA_ROOT):
    """Disk use of the media folder in KiB, for the admin dashboard."""
    # The pipe needs a shell; the only variable part is quoted.
    out = subprocess.run(
        f"du -sk {shlex.quote(root)} | cut -f1",
        shell=True,
        check=True,
        capture_output=True,
        text=True,
        timeout=30,
    )
    return int(out.stdout.strip())
EOF
cat > 'media/views.py' <<'EOF'
import os
import subprocess

from media.thumbs import make_thumbnail
from media.uploads import UploadError, save_upload


def upload_view(request):
    """POST /media: store the file and its thumbnail."""
    upload = request.files["file"]
    try:
        path = save_upload(upload.filename, upload.read())
    except UploadError as exc:
        return 400, {"error": str(exc)}
    try:
        thumb = make_thumbnail(path)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        os.remove(path)
        return 400, {"error": "not a valid image"}
    return 201, {"original": path, "thumbnail": thumb}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-23T15:20:00Z' GIT_COMMITTER_DATE='2026-07-23T15:20:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Generate thumbnails and report storage use'
