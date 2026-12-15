# Getting started

Install the package and create a client with your API token.

```js
const { createClient } = require('@harborline/accounts-client')

const client = createClient({ baseUrl: 'https://accounts.harborline.io/v1', token: process.env.HL_TOKEN })

const user = await client.fetchUser('u_123')
console.log(user.email)
```

`fetchUser` resolves to the user object. See [Users](users.md) for every field.
