# Examples

## Rename a user

```js
const user = await client.fetchUser('u_123')
await client.updateUser(user.id, { name: user.name.trim() })
```

## Export every email

```js
let cursor
do {
  const page = await client.listUsers({ cursor })
  for (const u of page.items) console.log(u.email)
  cursor = page.next
} while (cursor)
```
