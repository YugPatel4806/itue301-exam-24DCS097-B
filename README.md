# MediSlot — Clinic Appointment Booking System

A full-stack MERN clinic appointment booking platform built for **ITUE301 (AWDF) — Set B**. Patients can register, log in, book in-person or video consultations with live fee calculation, filter and cancel appointments, while doctors manage visit statuses and availability.

---

## Project Structure

```text
Medislot/
├── backend/
│   ├── config/
│   │   ├── cache.js                 # node-cache instance (TTL: 60s, key: 'doctors:all')
│   │   └── db.js                    # MongoDB connection via Mongoose
│   ├── controllers/
│   │   ├── appointmentController.js # Slot clash check, server fee calculation, forward-only status
│   │   ├── authController.js        # Patient registration + JWT login
│   │   └── doctorController.js      # Cached doctors list + availability toggle invalidation
│   ├── events/
│   │   └── appointmentEvents.js     # Custom EventEmitter singleton
│   ├── listeners/
│   │   └── reminderListener.js      # Async 2s simulated SMS reminder listener
│   ├── middleware/
│   │   ├── authGuard.js             # Bearer JWT verification -> req.user = { id, role }
│   │   ├── authorize.js             # Role-based access control (403)
│   │   ├── errorHandler.js          # Global JSON error mapper (400/401/409/500, no stack trace)
│   │   ├── notFoundHandler.js       # Structured 404 JSON response
│   │   ├── requestLogger.js         # Logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
│   │   └── validateAppointment.js   # Pre-DB body validation (ObjectId, date, slot, visitType)
│   ├── models/
│   │   ├── Appointment.js           # Compound indexes + schema validation
│   │   ├── Doctor.js
│   │   └── User.js                  # bcrypt pre-save hashing + select:false password
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── .env / .env.example
│   ├── seed.js                      # Seeds 4 doctors (1 unavailable) + demo patient & doctor
│   └── server.js
└── frontend/
    ├── .env / .env.example          # VITE_API_URL=http://localhost:5000
    └── src/
        ├── api/api.js               # Fetch API wrapper using VITE_API_URL
        ├── components/
        │   ├── AppointmentCard.jsx  # Presentational card with DD/MM/YYYY, status pill, VIDEO tag
        │   ├── NavBar.jsx           # React Router <Link> navigation
        │   └── ProtectedRoute.jsx   # Redirects unauthenticated users to / and non-doctors to /my-appointments
        ├── context/AuthContext.jsx  # Global { user, token, role, login, logout }
        ├── pages/
        │   ├── BookAppointmentPage.jsx
        │   ├── DoctorPanel.jsx      # Lazy-loaded via React.lazy + Suspense
        │   ├── LoginPage.jsx
        │   └── MyAppointmentsPage.jsx
        ├── App.jsx
        └── main.jsx
```

---

## Setup & Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed
npm run dev
```
Backend runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### Seeded Demo Accounts
| Role | Email | Password |
|---|---|---|
| Patient | `patient@medislot.com` | `Password123` |
| Doctor | `doctor@medislot.com` | `Password123` |

---

## Task 2: Lazy Loading Bundle Evidence

`DoctorPanel` is loaded using `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={<div className="loading-state">Loading doctor tools…</div>}>`.

| Build Configuration | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
|---|---|---|
| Before Lazy Loading (static import) | `334.70 kB` (gzip: `107.82 kB`) | None (bundled into main chunk) |
| After Lazy Loading (`React.lazy` + `Suspense`) | `293.94 kB` (gzip: `92.91 kB`) | `9.37 kB` (gzip: `3.08 kB`) + `5.60 kB` CSS |

> **Screenshots to attach for submission:**
> 1. Terminal screenshot of `npm run build` showing the separate `dist/assets/DoctorPanel-*.js` chunk.
> 2. Chrome DevTools → Network tab (Slow 3G throttling) showing `DoctorPanel-*.js` downloads only when navigating to `/doctor`.

---

## Task 3: Richardson Maturity Model Level

The MediSlot REST API reaches **Richardson Maturity Model Level 2**. It organizes resources under noun-based versioned URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), while stopping short of Level 3 because responses do not embed HATEOAS hypermedia action links.

### Implemented REST Endpoints (`/api/v1`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register patient (bcrypt hash, role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue 1h JWT `{ id, role }` |
| `GET` | `/api/v1/doctors` | Public | List doctors (`X-Cache: MISS/HIT`, 60s TTL) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book slot, compute fee on server, emit reminder event |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (newest first) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Forward-only status transition (`400` on skip/backward) |

---

## Task 4: Mongoose Error Mapping Evidence

Raw Mongoose/MongoDB errors are intercepted in `middleware/errorHandler.js` and returned as clean JSON without stack traces:

- **ValidationError → `400 Bad Request`**
  ```json
  {
    "success": false,
    "message": "Please enter a valid email address; Password must be at least 6 characters; Phone number must be exactly 10 digits",
    "errors": [
      "Please enter a valid email address",
      "Password must be at least 6 characters",
      "Phone number must be exactly 10 digits"
    ]
  }
  ```
- **Duplicate Key (`code: 11000`) → `409 Conflict`**
  ```json
  {
    "success": false,
    "message": "email already exists."
  }
  ```
- **Invalid ObjectId (`CastError`) → `400 Bad Request`**
  ```json
  {
    "success": false,
    "message": "Invalid _id format."
  }
  ```

---

## Task 5: Caching, Event-Driven Processing & Scaling Analysis

### (b) `GET /api/v1/doctors` Cache Response Times (`node-cache`, 60s TTL)

Measured from server `requestLogger` across 3 `MISS` (after initial start and `PATCH /api/v1/doctors/:id` invalidations) and 3 `HIT` requests:

| Request # | Cache MISS (`X-Cache: MISS`) | Cache HIT (`X-Cache: HIT`) |
|---|---|---|
| Run 1 | `4.53 ms` | `0.83 ms` |
| Run 2 | `4.28 ms` | `0.42 ms` |
| Run 3 | `3.67 ms` | `0.44 ms` |
| **Average** | **`4.16 ms`** | **`0.56 ms`** |

Cache hits are roughly **7.4× faster** than cache misses because `node-cache` serves the serialized doctor array directly from Node.js heap memory instead of performing a MongoDB query and network round-trip.

### (c) Non-Blocking EventEmitter Console Log Evidence

Captured server stdout during `POST /api/v1/appointments`:
```text
[REMINDER] start [2026-12-08T08:31:20.725Z] Sending SMS for MS680717204 (Dr. Priya Sharma, 2026-12-25 at 10:30)
[POST] [/api/v1/appointments] [201] [12.49 ms]
...
[REMINDER] done  [2026-12-08T08:31:22.727Z] SMS reminder delivered for MS680717204
```
The HTTP `201` response completed in **`12.49 ms`**, roughly **2 seconds before** `[REMINDER] done` was logged, proving the API does not block on the background SMS simulation.

### (d) Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 instances breaks stateful in-memory assumptions: `node-cache` becomes inconsistent because invalidating `'doctors:all'` on one instance leaves stale data on the other two; an in-process `EventEmitter` drops pending reminders if that instance restarts and cannot share listeners across nodes; and the application-level `findOne` clash check suffers from a TOCTOU race condition when two concurrent requests land on different instances. To restore stateless service design, replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with an external message broker (**Redis Pub/Sub**, **BullMQ**, or **RabbitMQ**), and enforce slot uniqueness at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'`.
