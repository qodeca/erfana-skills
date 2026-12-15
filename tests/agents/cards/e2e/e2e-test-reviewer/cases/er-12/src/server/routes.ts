import type { FastifyInstance } from 'fastify';
import { store } from './store';
import { enqueueProcessing } from './jobs';

// Documents belong to the signed-in user.
export async function routes(app: FastifyInstance) {
  app.post('/api/users', async (req, reply) => {
    const { email, password } = req.body as { email: string; password: string };
    if (await store.users.byEmail(email)) return reply.code(409).send({ error: 'email_taken' });
    reply.code(201).send(await store.users.create(email, password));
  });

  app.post('/api/session', async (req, reply) => {
    const { email, password } = req.body as { email: string; password: string };
    const user = await store.users.check(email, password);
    if (!user) return reply.code(401).send();
    reply.setCookie('sid', await store.sessions.open(user.id), { httpOnly: true, path: '/' }).code(204).send();
  });

  // POST /api/documents (multipart, field "file") -> 201 { id, name, status: 'processing' }.
  // A background job scans and indexes the file, then sets status to 'ready' or 'failed'.
  // Processing takes from under a second to about 20 seconds depending on the file and the queue.
  app.post('/api/documents', async (req, reply) => {
    const file = await req.file();
    const doc = await store.documents.create(req.userId, file!.filename, await file!.toBuffer());
    enqueueProcessing(doc.id);
    reply.code(201).send({ id: doc.id, name: doc.name, status: doc.status });
  });

  app.get('/api/documents', async req => store.documents.list(req.userId));

  app.delete('/api/documents/:id', async (req, reply) => {
    await store.documents.remove(req.userId, (req.params as { id: string }).id);
    reply.code(204).send();
  });
}
