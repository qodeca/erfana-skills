// API routes (Next.js route handlers under src/app/api). Summary of the behaviour the UI relies on:
//
// POST  /api/signup          { email, password, name } -> 201 and a session cookie.
//                            409 { error: 'email_taken' } when an account with that email exists (emails are unique).
// POST  /api/session         { email, password } -> 204 and a session cookie; 401 otherwise.
// GET   /api/profile         -> { email, displayName } of the signed-in member.
// PATCH /api/profile         { displayName } -> 200; 400 { error: 'display_name_required' } for an empty name.
// POST  /api/password-reset  { email } -> 202 always (no account enumeration); sends one reset mail when the
//                            email belongs to an account. All mail in dev and CI goes to the local mail sink
//                            (package.json "mail-sink"), which keeps one shared inbox: GET /api/v1/messages
//                            lists every message, DELETE /api/v1/messages empties it.
export {};
