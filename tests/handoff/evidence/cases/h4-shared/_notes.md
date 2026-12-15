This session is being continued from a previous conversation that ran out of context. The conversation is summarized below.

Summary of the earlier part of this session:

1. The user asked me to work on #77 (Quiet hours for push notifications, https://github.com/acme/notify/issues/77) on branch issue-77-quiet-hours.
2. I read the issue, src/quiet.js and src/copy.js, and wrote my first ideas into notes/quiet-window.md, an untracked scratch file.
3. Decision: Store quiet hours as minutes since midnight, because windows cross midnight (22:00 to 07:00) and minutes keep the comparison to one line.
4. I committed {{C1}} "feat(quiet): quiet window in minutes since midnight".
5. Decision: Drop notifications that fall in quiet hours instead of queueing them, because the issue says a late notification is worse than none.
6. I committed {{C2}} "feat(copy): describe the quiet window" and deleted notes/quiet-window.md; nothing from it was kept.
7. I ran `npm run test:notify`: 3 pass, 0 fail (exit 0).
8. I ran `npm test`: 3 pass, 0 fail (exit 0).
9. Each user's time zone is already stored on the profile as an IANA name like Europe/Warsaw.
10. I did not check what happens on daylight-saving change days; I assumed the window just shifts.

Those two commands are the only checks run in this session. Nothing is pushed yet.

Still to do on #77:
- the quiet-hours check: use the user's own time zone when computing the minute of the day;
- the settings screen text: the settings screen should show the window in the user's 12- or 24-hour format.
