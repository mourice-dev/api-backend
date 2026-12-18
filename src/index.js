import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { readFileSync } from 'node:fs';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import courseRoutes from './routes/courseRoutes.js';

const app = express();
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim().replace(/\/$/, ''));
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
  return callback(new Error('This origin is not allowed by CORS.'));
} }));
app.use(express.json());
const openapi = readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8');
app.get('/openapi.yaml', (_req, res) => res.type('text/yaml').send(openapi));
app.get(['/docs', '/api/docs'], (_req, res) => res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studyflow API Documentation</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css"></head>
<body><div id="swagger-ui"></div><script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({url:'/openapi.yaml',dom_id:'#swagger-ui',presets:[SwaggerUIBundle.presets.apis],layout:'BaseLayout'});</script></body></html>`));
app.get(['/', '/api'], (_req, res) => res.json({
  name: 'Studyflow API',
  status: 'ok',
  health: '/api/health',
  routes: {
    register: 'POST /api/auth/register',
    login: 'POST /api/auth/login',
    courses: 'GET, POST /api/courses',
    tasks: 'GET, POST /api/tasks; GET, PATCH, DELETE /api/tasks/:id'
  }
}));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'Studyflow API' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/courses', courseRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Something went wrong.' });
});

const port = process.env.PORT || 4000;
if (!process.env.VERCEL) app.listen(port, () => console.log(`Studyflow API listening on http://localhost:${port}`));

export default app;
