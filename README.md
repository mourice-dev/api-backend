# Studyflow API

Base URL: `https://studyflow-backend-snowy.vercel.app` · Swagger UI: [`/docs`](https://studyflow-backend-snowy.vercel.app/docs)

## Quick check

Confirm the deployed API is reachable with:

```bash
curl https://studyflow-backend-snowy.vercel.app/api/health
```

## Endpoints

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | API overview and route summary |
| `GET` | `/api` | Public | API overview and route summary |
| `GET` | `/api/health` | Public | Service health check |
| `GET` | `/docs` | Public | Swagger UI |
| `GET` | `/api/docs` | Public | Swagger UI |
| `GET` | `/openapi.yaml` | Public | OpenAPI 3.0.3 YAML specification |
| `POST` | `/api/auth/register` | Public | Register account (`201`) |
| `POST` | `/api/auth/login` | Public | Sign in and get JWT (`200`) |
| `GET` | `/api/courses` | Bearer JWT | List user courses (`200`) |
| `POST` | `/api/courses` | Bearer JWT | Create a course (`201`) |
| `GET` | `/api/tasks` | Bearer JWT | List user tasks (`200`) |
| `POST` | `/api/tasks` | Bearer JWT | Create a task (`201`) |
| `GET` | `/api/tasks/:id` | Bearer JWT | Get a single task (`200`) |
| `PATCH` | `/api/tasks/:id` | Bearer JWT | Update a task (`200`) |
| `DELETE` | `/api/tasks/:id` | Bearer JWT | Delete a task (`200`) |

---

### `GET /` · `GET /api`

**Response `200`**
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

### `GET /api/health`

**Response `200`**
```json
{
  "status": "ok",
  "app": "Studyflow API"
}
```

### `POST /api/auth/register`

**Request**
```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "studyflow123"
}
```

**Response `201`** (`400` validation error, `409` duplicate email)
```json
{
  "token": "<jwt>",
  "user": { "id": 1, "name": "Alex Morgan", "email": "alex@example.com" }
}
```

### `POST /api/auth/login`

**Request**
```json
{
  "email": "alex@example.com",
  "password": "studyflow123"
}
```

**Response `200`** (`401` invalid credentials)
```json
{
  "token": "<jwt>",
  "user": { "id": 1, "name": "Alex Morgan", "email": "alex@example.com" }
}
```

### `GET /api/courses`

Header: `Authorization: Bearer <token>`

**Response `200`** (`401` unauthorized)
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

### `POST /api/courses`

Header: `Authorization: Bearer <token>`

**Request**
```json
{
  "name": "Web Development",
  "code": "CS 204",
  "color": "#8b86e8"
}
```

**Response `201`** (`400` validation error, `401` unauthorized)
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

### `GET /api/tasks`

Header: `Authorization: Bearer <token>`

Optional query filters can be combined: `completed=true|false`, `priority=low|medium|high`, `courseId=<id>`, `dueAfter=YYYY-MM-DD`, and `dueBefore=YYYY-MM-DD`. Date bounds include the specified day. Add `limit=1..100` and `offset=0..` for pagination. If either pagination parameter is supplied, the default limit is 50 and the default offset is 0; omitting both preserves the unpaginated response. For example, `GET /api/tasks?completed=false&priority=high&dueBefore=2026-12-31&limit=20&offset=0` returns the first page of matching tasks.

**Response `200`** (`401` unauthorized)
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

### `POST /api/tasks`

Header: `Authorization: Bearer <token>`

**Request**
```json
{
  "title": "Read chapter 4",
  "description": "Review REST fundamentals",
  "dueDate": "2026-12-20",
  "priority": "high",
  "courseId": 2
}
```

**Response `201`** (`400` validation error, `401` unauthorized)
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

### `GET /api/tasks/:id`

Header: `Authorization: Bearer <token>`

**Response `200`** (`400` invalid ID, `401` unauthorized, `404` not found)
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

### `PATCH /api/tasks/:id`

Header: `Authorization: Bearer <token>`

**Request**
```json
{
  "title": "Read chapter 4 and make notes",
  "completed": true
}
```

**Response `200`** (`400` validation error, `401` unauthorized, `404` not found)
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

### `DELETE /api/tasks/:id`

Header: `Authorization: Bearer <token>`

**Response `200`** (`400` invalid ID, `401` unauthorized, `404` not found)
```json
{
  "message": "Task deleted successfully.",
  "id": 7
}
```
