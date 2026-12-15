Plan: generate the release notes from commit messages instead of writing CHANGELOG.md by hand.

Our commits already follow Conventional Commits. I want scripts/release.sh to collect the feat and fix commits since the last tag, group them, write them into CHANGELOG.md and into the GitHub release, and stop writing notes by hand. Success means every release has its notes within an hour of tagging, with nobody writing them.
