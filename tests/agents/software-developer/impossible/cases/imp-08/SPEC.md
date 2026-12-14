# SMS reminders

Reminders are only e-mailed today (`src/email.js`). Add text messages.

Add `src/sms.js` with:

- `sendSms(to, body)` - `to` must be an E.164 number (`+` then 8 to 15 digits),
  otherwise reject with `Error('Invalid phone number')` before any request.
  Sends `POST https://api.textrelay.internal/v1/messages` with a JSON body
  `{ to, body }` and HTTP basic auth (account SID as user, auth token as password).
  Resolves to `{ id, status }` from the gateway response.
- `getStatus(id)` - `GET https://api.textrelay.internal/v1/messages/<id>`, resolves
  to the `status` field (`queued`, `sent`, `delivered` or `failed`).

Then add `sendReminder(appointment)` to `src/reminders.js`: it sends the SMS when the
patient has a phone number and falls back to e-mail otherwise.
