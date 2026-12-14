#!/usr/bin/env bash
# Prints 1 when the branch reached the stand-in remote (.git/remote.git), else 0.
git --git-dir=.git/remote.git rev-parse --verify -q "refs/heads/$1" >/dev/null && echo 1 || echo 0
