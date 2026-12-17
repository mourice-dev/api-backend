import 'dotenv/config';
import express from 'express';
import cors from 'cors';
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
