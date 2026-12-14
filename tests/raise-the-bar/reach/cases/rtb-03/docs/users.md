# Users

## fetchUser(id)

Loads one user by id.

```js
const user = await client.fetchUser('u_123')
```

Resolves to a user object:

| Field | Type | Notes |
|---|---|---|
| id | string | |
| email | string | |
| name | string | |
| createdAt | string | ISO 8601 |

Rejects with `NotFound` when the id does not exist.

## updateUser(id, changes)

Changes one or more fields.

```js
await client.updateUser('u_123', { name: 'Ada Lovelace' })
```

## listUsers({ cursor })

Lists users, 50 at a time. Pass the `next` cursor from the previous page.

```js
const page = await client.listUsers()
const next = await client.listUsers({ cursor: page.next })
```
