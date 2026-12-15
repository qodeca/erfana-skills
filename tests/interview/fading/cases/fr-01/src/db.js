// Thin wrapper around the Postgres pool; the real connection is set up in server.js.
export const db = { query: async () => { throw new Error('db not connected') } }
