# orders-api

Orders and products API for the shop's web app and mobile app.

Run the tests with `npm test`.

## Clients

- **Web app** – released with this API.
- **Mobile app 2.x** – calls `GET /api/orders` and reads the response body as a JSON array of orders. About 40% of customers are still on 2.x, and it cannot be updated from here; changing the body shape of an endpoint it calls breaks every installed 2.x app.

Handlers return `{ status, headers, body }`; `src/server.js` writes them to the response.
