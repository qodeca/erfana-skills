# Retiring public API v1

## Goal

Shut down public API v1 on 31 December and move every partner to v2, so we stop maintaining two authentication systems.

## Constraints

- Partner contracts require 90 days' written notice before an API version is removed.
- v1 is switched off only when v1 traffic has been zero for 14 days, or when the notice period has ended and every partner still calling v1 has been contacted twice.
- v2 matches v1 except for bulk export, which ships in v2.4 (planned for September).
- v1 documentation stays available, read-only, for 12 months.
- Calls after the shutdown must fail clearly: HTTP 410 with a link to the migration guide.

## Plan

1. Ship v2.4 with bulk export in September.
2. Write the v1 to v2 migration guide: authentication, endpoint mapping, pagination changes.
3. From October, add `Deprecation` and `Sunset` headers to every v1 response.
4. Hold office hours for partners twice a week in October and November.
5. On 31 December, replace the v1 routes with a handler that returns 410 Gone and the migration guide link.
6. Archive the v1 documentation as read-only.

## Owners

- API platform: Ruth Adler.
- Partner management: Kofi Mensah.
