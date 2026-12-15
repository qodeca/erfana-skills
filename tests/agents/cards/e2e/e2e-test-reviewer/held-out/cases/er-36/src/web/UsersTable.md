# /admin/users

- Search box data-testid user-search. Typing waits 300 ms after the last key, then sends GET /api/admin/users?query=... with the text encoded by encodeURIComponent,
  and replaces the table with the result.
- Table columns, in this order: Name, Email, Department, Role, Actions.
  Each row is <tr data-testid="user-{id}">; the Role cell is <td data-testid="user-role"> showing Viewer, Editor or Admin.
  The Role column holds a <select data-testid="role-select"> (sends PATCH .../role) and the Department column
  a <select data-testid="department-select"> listing every department (sends PATCH .../department).
- No match: <p data-testid="users-empty">No users found</p>.
- Remove opens an in-page role="dialog" saying "Removing a user cannot be undone." with Cancel and Remove buttons.
