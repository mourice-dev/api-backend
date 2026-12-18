# Studyflow API Backend

RESTful backend for **Studyflow**, a student coursework and deadline planner built with **Node.js**, **Express**, **PostgreSQL**, and **JWT** authentication using an **MVC** architecture.

- **Backend Repository:** https://github.com/mourice-dev/api-backend
- **Frontend Repository:** https://github.com/mourice-dev/api-frontend
- **Production Base URL:** `https://studyflow-backend-snowy.vercel.app`
- **Interactive Swagger UI:** https://studyflow-backend-snowy.vercel.app/docs (also at `/api/docs`)
- **OpenAPI 3.0.3 Spec:** https://studyflow-backend-snowy.vercel.app/openapi.yaml

---

## Table of Contents

1. [Tech Stack & Architecture](#tech-stack--architecture)
2. [Database Schema & ERD](#database-schema--erd)
3. [Authentication & Security](#authentication--security)
4. [API Endpoints Reference](#api-endpoints-reference)
   - [System & Documentation](#system--documentation)
   - [Authentication](#authentication)
   - [Courses](#courses)
   - [Tasks](#tasks)
5. [Error Handling](#error-handling)
6. [Local Development](#local-development)
7. [Environment Variables](#environment-variables)
8. [Vercel Deployment](#vercel-deployment)

---

## Tech Stack & Architecture

- **Runtime & Framework:** Node.js (ES Modules) + Express 4
- **Database:** PostgreSQL (`pg` connection pool, Neon-compatible TLS in production)
- **Authentication:** `bcryptjs` (12 salt rounds) + `jsonwebtoken` (7-day Bearer JWTs)
- **API Spec & Docs:** OpenAPI 3.0.3 (`openapi.yaml`) rendered with Swagger UI

### MVC Directory Layout

```text
backend/
├── openapi.yaml                  # OpenAPI 3.0.3 specification
├── schema.sql                    # PostgreSQL DDL (tables, constraints, index)
├── package.json
├── .env.example
└── src/
    ├── index.js                  # Express app, CORS, Swagger UI, routes, error handler
    ├── config.js                 # JWT secret loading & production length guard
    ├── db.js                     # PostgreSQL Pool configuration
    ├── middleware/
    │   └── auth.js               # requireAuth Bearer JWT verification middleware
    ├── routes/
    │   ├── authRoutes.js         # /api/auth/*
    │   ├── courseRoutes.js       # /api/courses/*
    │   └── taskRoutes.js         # /api/tasks/*
    ├── controllers/
    │   ├── authController.js     # Input validation, password hashing, JWT issuance
    │   ├── courseController.js   # Course validation & HTTP responses
    │   └── taskController.js     # Task validation, ownership checks, CRUD responses
    ├── models/
    │   ├── userModel.js          # Parameterized SQL queries for users
    │   ├── courseModel.js        # Parameterized SQL queries for courses
    │   └── taskModel.js          # Parameterized SQL queries for tasks
    └── scripts/
        └── migrate.js            # Applies schema.sql to DATABASE_URL
```

---

## Database Schema & ERD

Defined in [`schema.sql`](./schema.sql):

```mermaid
erDiagram
    USERS ||--o{ COURSES : owns
    USERS ||--o{ TASKS : creates
    COURSES o|--o{ TASKS : groups
    USERS {
        serial id PK
        varchar name
        varchar email UK
        text password_hash
        timestamptz created_at
    }
    COURSES {
        serial id PK
        integer user_id FK
        varchar name
        varchar code
        varchar color
        timestamptz created_at
    }
    TASKS {
        serial id PK
        integer user_id FK
        integer course_id FK
        varchar title
        text description
        date due_date
        varchar priority
        boolean completed
        timestamptz created_at
        timestamptz updated_at
    }
```

Key constraints:
- `users.email` is unique and stored in lowercase.
- Deleting a user cascades to their `courses` and `tasks` (`ON DELETE CASCADE`).
- Deleting a course sets `tasks.course_id` to `NULL` (`ON DELETE SET NULL`).
- `tasks.priority` is restricted by `CHECK (priority IN ('low', 'medium', 'high'))` (default `'medium'`).
- Index `tasks_user_due_date_idx` on `tasks(user_id, due_date)` optimizes per-user task queries.

---

## Authentication & Security

- **Bearer JWT:** Protected routes (`/api/courses` and `/api/tasks`) pass through `requireAuth`, which expects:
  ```http
  Authorization: Bearer <jwt_token>
  ```
- **Per-User Data Isolation:** Every SQL query for courses and tasks filters by `req.user.id`, preventing users from reading or modifying another user's records. Course ownership is verified before attaching a `courseId` to a task.
- **SQL Injection Protection:** All database queries use parameterized `$1, $2, ...` placeholders via `pg`.
- **CORS:** Allows configured origins in `FRONTEND_URL` (comma-separated) plus requests without an `Origin` header (curl, Postman, health checks).

---

## API Endpoints Reference

All API routes below are prefixed with `/api` unless noted otherwise.

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` or `/api` | Public | API overview and route summary |
| `GET` | `/api/health` | Public | Service health check |
| `GET` | `/docs` or `/api/docs` | Public | Interactive Swagger UI |
| `GET` | `/openapi.yaml` | Public | Raw OpenAPI 3.0.3 YAML specification |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT |
| `GET` | `/api/courses` | Bearer JWT | List the signed-in user's courses |
| `POST` | `/api/courses` | Bearer JWT | Create a new course |
| `GET` | `/api/tasks` | Bearer JWT | List the signed-in user's tasks |
| `POST` | `/api/tasks` | Bearer JWT | Create a new task |
| `GET` | `/api/tasks/:id` | Bearer JWT | Get a single task by ID |
| `PATCH` | `/api/tasks/:id` | Bearer JWT | Partially update a task |
| `DELETE` | `/api/tasks/:id` | Bearer JWT | Delete a task |

---

### System & Documentation

#### `GET /api` (or `GET /`)
Returns basic service metadata and available route summaries.

```bash
curl https://studyflow-backend-snowy.vercel.app/api
```

**Response `200 OK`:**
```json
{
  "name": "Studyflow API",
  "status": "ok",
  "health": "/api/health",
  "routes": {
    "register": "POST /api/auth/register",
    "login": "POST /api/auth/login",
    "courses": "GET, POST /api/courses",
    "tasks": "GET, POST /api/tasks; GET, PATCH, DELETE /api/tasks/:id"
  }
}
```

#### `GET /api/health`
Health check endpoint for monitoring and deployment verification.

```bash
curl https://studyflow-backend-snowy.vercel.app/api/health
```

**Response `200 OK`:**
```json
{
  "status": "ok",
  "app": "Studyflow API"
}
```

---

### Authentication

#### `POST /api/auth/register`
Creates a new student account and returns a 7-day JWT.

**Validation Rules:**
- `name`: required non-empty string, max 120 characters.
- `email`: required valid email address (stored lowercase, must be unique).
- `password`: required string, minimum 8 characters.

```bash
curl -X POST https://studyflow-backend-snowy.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "password": "studyflow123"
  }'
```

**Response `201 Created`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Alex Morgan",
    "email": "alex@example.com"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing fields, invalid name/email, or password shorter than 8 characters.
- `409 Conflict` — `{ "message": "An account with that email already exists." }`

---

#### `POST /api/auth/login`
Authenticates an existing user and returns a 7-day JWT.

```bash
curl -X POST https://studyflow-backend-snowy.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alex@example.com",
    "password": "studyflow123"
  }'
```

**Response `200 OK`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Alex Morgan",
    "email": "alex@example.com"
  }
}
```

**Error Responses:**
- `401 Unauthorized` — `{ "message": "That email and password do not match." }`

---

### Courses

All `/api/courses` endpoints require `Authorization: Bearer <token>`.

#### `GET /api/courses`
Lists all courses belonging to the signed-in user, ordered by `created_at`, including `task_count` (the count of incomplete tasks in each course).

```bash
curl https://studyflow-backend-snowy.vercel.app/api/courses \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response `200 OK`:**
```json
[
  {
    "id": 2,
    "name": "Web Development",
    "code": "CS 204",
    "color": "#8b86e8",
    "task_count": 3
  }
]
```

#### `POST /api/courses`
Creates a course for the signed-in user.

**Validation Rules:**
- `name`: required non-empty string, max 120 characters.
- `code`: optional string, max 30 characters.
- `color`: optional 6-digit hex color (`#RRGGBB`), defaults to `#8b86e8`.

```bash
curl -X POST https://studyflow-backend-snowy.vercel.app/api/courses \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Web Development",
    "code": "CS 204",
    "color": "#8b86e8"
  }'
```

**Response `201 Created`:**
```json
{
  "id": 2,
  "user_id": 1,
  "name": "Web Development",
  "code": "CS 204",
  "color": "#8b86e8",
  "created_at": "2026-12-18T14:10:00.000Z"
}
```

---

### Tasks

All `/api/tasks` endpoints require `Authorization: Bearer <token>`.

#### `GET /api/tasks`
Lists all tasks belonging to the signed-in user, joined with `course_name` and `course_color`, ordered by `completed ASC, due_date ASC NULLS LAST`.

```bash
curl https://studyflow-backend-snowy.vercel.app/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response `200 OK`:**
```json
[
  {
    "id": 7,
    "title": "Read chapter 4",
    "description": "Review REST fundamentals",
    "due_date": "2026-12-20T00:00:00.000Z",
    "priority": "high",
    "completed": false,
    "course_id": 2,
    "course_name": "Web Development",
    "course_color": "#8b86e8"
  }
]
```

#### `POST /api/tasks`
Creates a task for the signed-in user.

**Validation Rules:**
- `title`: required non-empty string, 1–240 characters.
- `description`: optional string (defaults to `""`).
- `dueDate`: optional `YYYY-MM-DD` real calendar date or `null`.
- `priority`: optional `"low"`, `"medium"`, or `"high"` (defaults to `"medium"`).
- `courseId`: optional positive integer belonging to the signed-in user, or `null`.

```bash
curl -X POST https://studyflow-backend-snowy.vercel.app/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Read chapter 4",
    "description": "Review REST fundamentals",
    "dueDate": "2026-12-20",
    "priority": "high",
    "courseId": 2
  }'
```

**Response `201 Created`:**
```json
{
  "id": 7,
  "user_id": 1,
  "course_id": 2,
  "title": "Read chapter 4",
  "description": "Review REST fundamentals",
  "due_date": "2026-12-20T00:00:00.000Z",
  "priority": "high",
  "completed": false,
  "created_at": "2026-12-18T14:11:00.000Z",
  "updated_at": "2026-12-18T14:11:00.000Z"
}
```

#### `GET /api/tasks/:id`
Fetches a single task owned by the signed-in user, including `course_name` and `course_color`.

```bash
curl https://studyflow-backend-snowy.vercel.app/api/tasks/7 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response `200 OK`:**
```json
{
  "id": 7,
  "title": "Read chapter 4",
  "description": "Review REST fundamentals",
  "due_date": "2026-12-20T00:00:00.000Z",
  "priority": "high",
  "completed": false,
  "course_id": 2,
  "course_name": "Web Development",
  "course_color": "#8b86e8"
}
```

#### `PATCH /api/tasks/:id`
Partially updates any combination of `title`, `description`, `dueDate`, `priority`, `completed`, or `courseId` (also accepts `course_id`).

```bash
curl -X PATCH https://studyflow-backend-snowy.vercel.app/api/tasks/7 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Read chapter 4 and make notes",
    "completed": true
  }'
```

**Response `200 OK`:**
```json
{
  "id": 7,
  "user_id": 1,
  "course_id": 2,
  "title": "Read chapter 4 and make notes",
  "description": "Review REST fundamentals",
  "due_date": "2026-12-20T00:00:00.000Z",
  "priority": "high",
  "completed": true,
  "created_at": "2026-12-18T14:11:00.000Z",
  "updated_at": "2026-12-18T14:12:00.000Z"
}
```

#### `DELETE /api/tasks/:id`
Deletes a task owned by the signed-in user.

```bash
curl -X DELETE https://studyflow-backend-snowy.vercel.app/api/tasks/7 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response `200 OK`:**
```json
{
  "message": "Task deleted successfully.",
  "id": 7
}
```

---

## Error Handling

All error responses return JSON with a `message` field:

```json
{
  "message": "Please sign in to continue."
}
```

| Status | Meaning |
| :--- | :--- |
| `400` | Validation error (invalid ID, missing required fields, bad date/hex/priority, or unowned `courseId`) |
| `401` | Missing, malformed, or expired Bearer JWT, or invalid login credentials |
| `404` | Task not found for the authenticated user |
| `409` | Email already registered |
| `500` | Unexpected server or database error |

---

## Local Development

Requirements: Node.js 18+ and a PostgreSQL database (local or Neon).

```bash
npm install
copy .env.example .env
npm run db:migrate
npm run dev
```

Once running on `http://localhost:4000`:
- Health check: `http://localhost:4000/api/health`
- Swagger UI: `http://localhost:4000/docs`
- OpenAPI YAML: `http://localhost:4000/openapi.yaml`

A Postman collection (`Studyflow.postman_collection.json`) is also available in the [frontend repository](https://github.com/mourice-dev/api-frontend).

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Local HTTP port (defaults to `4000`) |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Neon TLS params recommended in production) |
| `JWT_SECRET` | Yes | Signing secret for JWTs (must be at least 32 characters when `NODE_ENV=production`) |
| `FRONTEND_URL` | Yes | Allowed CORS origin(s), comma-separated (e.g. `http://localhost:5173`) |
| `NODE_ENV` | Production | Set to `production` on Vercel to enforce TLS and `JWT_SECRET` length |

---

## Vercel Deployment

1. Import `mourice-dev/api-backend` as a Vercel project with the root at the repository root (`src/index.js` exports the Express `app`).
2. Configure `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, and `NODE_ENV=production` in Vercel Environment Variables.
3. Deploy and verify `GET /api/health` and `GET /docs`.
