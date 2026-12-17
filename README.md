# Studyflow backend

Express REST API using MVC and PostgreSQL. The React frontend is maintained separately at `mourice-dev/api-frontend`.

## Local development

```bash
npm install
copy .env.example .env
npm run db:migrate
npm run dev
```

Set `DATABASE_URL`, `JWT_SECRET` (at least 32 random characters in production), and `FRONTEND_URL` in `.env`. Never commit `.env`. `openapi.yaml` documents the API; the Postman collection is in the frontend repository.

## Vercel

Import this repository as a separate Vercel project with its root at the repository root. Express is exported from `src/index.js`. Add `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, and `NODE_ENV=production` to the Vercel project environment. `DATABASE_URL` must point to the Neon database and `FRONTEND_URL` must match the deployed frontend origin.
