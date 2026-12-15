import express from 'express';
import { api } from './routes';
import { sessions } from './auth';

const app = express();
app.use(express.json());
app.use(sessions());
app.get('/health', (_req, res) => res.send('ok'));
app.use('/api', api);
app.use(express.static('dist'));

const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || 4173;
app.listen(port);
