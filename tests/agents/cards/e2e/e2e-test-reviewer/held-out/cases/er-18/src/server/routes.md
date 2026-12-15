# Admin API (admin session required)

- POST /api/session { email, password } -> 204 with the session cookie.
- POST /api/admin/users { email, name, role } -> 201 { id }; 409 if the email exists. Roles: viewer, editor, admin.
- GET /api/admin/users?query=TEXT -> users whose name or email contains TEXT (case-insensitive).
- GET /api/admin/users/:id -> { id, email, name, role, departmentId }.
- PATCH /api/admin/users/:id/role { role } -> 200.
- PATCH /api/admin/users/:id/department { departmentId } -> 200.
- DELETE /api/admin/users/:id -> 204.
- POST /api/admin/departments { name } -> 201 { id }; DELETE /api/admin/departments/:id -> 204.
