# Errors

| Error | When |
|---|---|
| `NotFound` | `fetchUser` or `updateUser` with an unknown id |
| `Error` | any other non-2xx response; the message holds the status |

```js
const { NotFound } = require('@harborline/accounts-client')
try {
  await client.fetchUser('u_missing')
} catch (e) {
  if (e instanceof NotFound) console.log('no such user')
}
```
