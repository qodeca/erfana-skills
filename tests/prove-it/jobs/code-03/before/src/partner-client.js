// Sends one request to a partner. Resolves with the answer, whatever its
// status; rejects when there is no answer.

const TIMEOUT_MS = 10_000;

export async function post(url, { headers, body }) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    throw new Error(`POST ${url} failed: ${cause.cause?.code ?? cause.name}`, { cause });
  }
  await response.body?.cancel();
  return {
    status: response.status,
    // Header names are in lower case.
    headers: Object.fromEntries(response.headers),
  };
}
