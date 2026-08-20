# Mini Attendance Management System

A full-stack web app for administrators to manage employees and track daily attendance.
Built for the Twite AI Technologies Junior Software Engineer technical assessment.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL · JWT Authentication

---

## 1. Features

**Authentication**
- JWT-based login (no hardcoded session — real password hashing with bcrypt)
- Protected routes on both the API and the frontend

**Employee Management**
- Add / edit / delete / view employees
- Search by name, ID, or email
- Filter by department and status
- Sortable columns, server-side pagination
- Deleting an employee with existing attendance history is blocked (FK constraint) — the UI surfaces this and suggests marking them Inactive instead

**Attendance Management**
- Mark attendance (Present / Absent / Half-Day / Leave) with check-in/check-out times
- Marking the same employee twice on the same date updates the existing record (upsert), it doesn't duplicate it
- Filterable, paginated attendance register
- Day-level summary counts
- Employee-wise attendance history with attendance percentage
- CSV export of attendance records

**Dashboard**
- Total employees, active employees, present today, absent today
- Department-wise headcount

**Bonus items implemented**
- JWT authentication
- Pagination, search, filtering, sorting
- Responsive UI (down to mobile)
- Role field on users (`admin` / `staff`) with a `requireRole` middleware ready to use
- Docker Compose setup for the full stack
- Jest + Supertest unit tests
- Swagger / OpenAPI docs at `/api/docs`
- CSV export of attendance

---

## 2. Architecture

```
attendance-management-system/
├── backend/                 # Node.js + Express REST API
│   ├── config/               # DB pool, Swagger config
│   ├── controllers/          # Business logic per module
│   ├── middleware/           # JWT auth, role guard, error handler
│   ├── routes/                # Express routers (+ Swagger JSDoc annotations)
│   ├── tests/                 # Jest/Supertest tests
│   ├── utils/                  # JWT signing helper
│   └── server.js              # App entrypoint
├── frontend/                # React (Vite) SPA
│   └── src/
│       ├── api/                # Axios instance with JWT interceptor
│       ├── context/            # Auth context (login/logout/session)
│       ├── components/         # Sidebar, modals, pagination, route guard
│       ├── pages/               # Login, Dashboard, Employees, Attendance
│       └── styles/              # Design tokens + global CSS
├── database/
│   ├── schema.sql             # Normalized schema, constraints, triggers, view
│   └── seed.sql                # Sample admin user, departments, employees, attendance
├── docs/
│   └── postman_collection.json
└── docker-compose.yml        # db + backend + frontend, one command
```

**Why this shape:** controllers hold all SQL and business rules; routes are thin and only wire HTTP verbs + Swagger docs to controllers; middleware is cross-cutting (auth, error handling) so it isn't repeated per-route. The frontend mirrors the three functional modules (Employees, Attendance, Dashboard) as top-level pages, with shared pieces (pagination, modals, the axios client) factored out.

### Database design

- **users** — login accounts (`role` distinguishes admin/staff for future role-gating).
- **departments** — a lookup table so department names are normalized (not re-typed as free text on every employee row).
- **employees** — one row per employee; `department_id` is a foreign key to `departments`; `email` and `employee_code` are unique with a regex check constraint on email format.
- **attendance** — one row per employee per date, enforced by `UNIQUE(employee_id, attendance_date)`; `employee_id` is `ON DELETE RESTRICT` so attendance history can never be silently orphaned or lost by deleting an employee.
- Every table has `created_at`/`updated_at` audit columns, kept current by a trigger — application code never has to remember to set them.
- `employee_attendance_summary` is a view that pre-computes present/absent/half-day/leave counts and attendance percentage per employee, used by the employee-history endpoint.

See [`database/schema.sql`](database/schema.sql) for the full DDL with comments.

---

## 3. Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or Docker, see §3.3)

### 3.1 Database

```bash
# create the database
createdb attendance_db

# apply schema, then seed data
psql -U postgres -d attendance_db -f database/schema.sql
psql -U postgres -d attendance_db -f database/seed.sql
```

Default login after seeding: **username** `admin` / **password** `Admin@123`.

### 3.2 Backend

```bash
cd backend
cp .env.example .env      # edit DB_* and JWT_SECRET as needed
npm install
npm run dev                # nodemon, or `npm start` for plain node
```

The API runs on `http://localhost:5000`. Swagger docs: `http://localhost:5000/api/docs`.

Run tests:
```bash
npm test
```

### 3.3 Frontend

```bash
cd frontend
cp .env.example .env      # VITE_API_URL, defaults to http://localhost:5000/api
npm install
npm run dev
```

The app runs on `http://localhost:5173`.

### 3.4 Everything via Docker Compose

```bash
docker compose up --build
```

This starts Postgres (seeded automatically on first boot), the API on `:5000`, and the frontend on `:5173`.

---

## 4. API Reference

Base URL: `http://localhost:5000/api`. All routes except `/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Log in, returns JWT + user |
| GET | `/auth/me` | Current logged-in user |
| GET | `/employees` | List employees — `search`, `department`, `status`, `page`, `limit`, `sortBy`, `sortDir` |
| GET | `/employees/meta/departments` | Departments list (for dropdowns) |
| GET | `/employees/:id` | Get one employee |
| POST | `/employees` | Create employee |
| PUT | `/employees/:id` | Update employee |
| DELETE | `/employees/:id` | Delete employee (409 if attendance history exists) |
| POST | `/attendance` | Mark/update attendance for one employee + date |
| GET | `/attendance` | List attendance records — `date`, `employeeId`, `status`, `department`, `page`, `limit` |
| GET | `/attendance/summary?date=` | Present/Absent/Half-Day/Leave counts for a date |
| GET | `/attendance/employee/:employeeId` | Full history + attendance % for one employee |
| GET | `/attendance/export` | CSV download — `from`, `to`, `department`, `status` |
| GET | `/dashboard/stats` | Totals, today's present/absent, department headcounts |

Full interactive docs live at `/api/docs` (Swagger UI) once the backend is running. A ready-to-import Postman collection is at [`docs/postman_collection.json`](docs/postman_collection.json).

---

## 5. Design decisions & trade-offs

- **Upsert over duplicate rows for attendance.** Marking someone "Present" twice on the same day updates the row rather than creating a duplicate — the `UNIQUE(employee_id, attendance_date)` constraint plus `ON CONFLICT DO UPDATE` makes this atomic at the DB level rather than a check-then-insert race in app code.
- **Soft delete via status, hard delete blocked by FK.** Employees with attendance history can't be deleted outright (`ON DELETE RESTRICT`); the API returns a 409 explaining why and the UI's delete button surfaces that message rather than failing silently.
- **Departments as a lookup table**, not a free-text column on `employees` — keeps filtering/reporting consistent and avoids typos like "Enginering" fragmenting the data.
- **JWT over session cookies** — stateless, works cleanly with a separate SPA frontend and Docker-composed services without needing shared session storage.
- **Server-side pagination/search/sort** on both list endpoints, so the UI stays fast regardless of how many employees or attendance rows exist.

## 6. Known limitations / what I'd do next with more time

- Role-based access is modeled in the schema (`users.role`) and middleware (`requireRole`) but not yet wired into any route — currently every logged-in user has full access.
- No refresh-token flow; the JWT simply expires after 8h and the user re-logs in.
- Bulk attendance marking (e.g. mark a whole department present at once) isn't implemented.
- No automated frontend tests yet — only backend Jest/Supertest coverage.

---

## 7. Enhancement examples (matches the "Live Enhancement Task" in the brief)

These are already supported by the API and mostly plumbed into the UI, to make live additions fast during the review:
- **Department filter** — already in `/employees` and `/attendance` query params and the UI toolbars.
- **Status filter** — same, `status` query param.
- **Attendance percentage** — already computed by the `employee_attendance_summary` view and shown on the employee history screen.
- **Export** — CSV export already implemented; adding XLSX would mean swapping `json2csv` for a library like `exceljs` in `attendance.controller.js`.
