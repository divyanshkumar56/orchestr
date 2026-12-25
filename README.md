# Orchestr — Campus Venue-Lock & Event Operations Platform

**Live Demo:** [https://useorchestr.vercel.app](https://useorchestr.vercel.app)

A full-stack MERN platform that coordinates **campus venue & shared equipment reservations** (with two-stage In-Charge → OSA Dean approvals) alongside **concurrency-safe event registrations, FIFO waitlists, duplicate-proof QR door check-ins, HMAC-signed PDF certificates, and operational analytics**.

> **Project note:** Originally started as a campus group project (full commit history preserved for all contributors), then redesigned and extended here with a matte carbon-dark UI, quantity-aware equipment locking, live slot scheduling, an event dossier confirmation flow, a zero-dependency Node.js PDF 1.4 certificate generator, and Vercel Services deployment.

---

## Core Workflow

```mermaid
flowchart LR
  A[Admin: Catalog] --> B[Organizer: Provisional Hold + 15m Buffer]
  B --> C[Venue In-Charge: Stage 1]
  C --> D[OSA Dean: Stage 2 Lock]
  D --> E[Student: Atomic Seat / FIFO Waitlist]
  E --> F[Organizer: Single-Use QR Check-In]
  F --> G[Signed PDF Certificate + Public Verify]
```

1. **Resource Catalog (`Admin`):**
   - Manage real Chitkara campus venues (e.g., *Exploretorium*, *Explore Stars*, *Sportorium*, *Alpha/Beta Grounds*, *Seminar Halls*) with physical `capacity` and assigned `inchargeId`, plus shared equipment stock (*Wireless Mics*, *Projectors*, *PA Systems*, etc.).
2. **Provisional Hold & Quantity-Aware Conflict Prevention (`Club Organizer`):**
   - Submits an event request with `requestedSeats <= venue.capacity`, time window `[startTime, endTime]`, and exact equipment quantities.
   - Automatically enforces a **15-minute turnaround buffer** (`bufferEndTime = endTime + 15m`) across active holds (`PENDING_INCHARGE`, `PENDING_OSA_DEAN`, `APPROVED_OPEN`).
   - Displays **live occupied-slot chips** for the selected venue/day with one-click snap to the next free start time, and only locks the exact equipment units requested so remaining stock stays available for other clubs.
3. **Sequential Two-Stage Approval (`Venue In-Charge` → `OSA Dean`):**
   - **Stage 1:** Assigned Venue In-Charge verifies room/gear readiness (`PENDING_INCHARGE` → `PENDING_OSA_DEAN`).
   - **Stage 2:** OSA Dean sanctions the event (`PENDING_OSA_DEAN` → `APPROVED_OPEN`), permanently locking the venue and opening student registrations.
   - Rejecting or cancelling at any stage releases room and equipment holds immediately. Cancelling an `APPROVED_OPEN` event cascades to all active student registrations and revokes their QR tokens.
4. **Event Details, Atomic Seats & FIFO Waitlist (`Student`):**
   - Students inspect full event details (description, organizer, venue, schedule, clearance, live seat meter) in a confirmation modal before registering.
   - Unique compound index `{ eventId: 1, studentId: 1 }` prevents duplicate registrations.
   - Conditional atomic seat updates inside MongoDB transactions prevent overbooking under simultaneous clicks. Overflow signups enter a `WAITLISTED` queue and auto-promote in **FIFO order** when a confirmed student cancels.
5. **Replay-Proof Door QR Check-In (`Club Organizer` / `OSA Dean` / `Admin`):**
   - Camera and manual-token entrance scanner verifies authorization, matches the token to the event, and blocks reused screenshots with `409 Conflict: Duplicate Scan`.
   - Closing an event flags unscanned confirmed tickets as `NO_SHOW`.
6. **Zero-Dependency PDF Certificates & Analytics:**
   - `GET /api/registrations/:id/certificate` verifies `status === "CHECKED_IN"` and streams a landscape A4 PDF 1.4 certificate generated in pure Node.js (zero native/ESM font dependencies) with an **HMAC-SHA256** verification code and clickable public verify link (`/verify/:registrationId?code=...`).
   - `GET /api/analytics` runs MongoDB aggregation pipelines for turnout rates, no-show counts, waitlist promotions, venue utilization, and an append-only audit trail.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router 6, Tailwind CSS 3, Axios, Lucide Icons, `qrcode.react`, `html5-qrcode` |
| **Backend** | Node.js, Express 4, MongoDB & Mongoose 8 (transactions & aggregations), JWT, `bcryptjs` |
| **Certificates** | Pure-Node.js PDF 1.4 stream generator + HMAC-SHA256 verification (`server/services/certificateStream.js`) |
| **Deployment** | Vercel Services (`vercel.json` routing `/api/*` & `/health` → `server/`, `/*` → `client/`) |

---

## Quick Start (Local Development)

### Ports
- **Backend API:** `http://localhost:5050`
- **Frontend Client:** `http://localhost:5174`

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env    # Set MONGO_URI, JWT_SECRET, CERT_SIGNING_SECRET
npm install
npm run seed            # Seeds demo users, Chitkara venues, equipment, and sample events
npm run dev             # Starts Express API on http://localhost:5050
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev             # Starts Vite dev server on http://localhost:5174
```

> Locally, leave `VITE_API_URL` unset so Vite proxies `/api` to `http://localhost:5050`.

---

## Deploying on Vercel

This repo is configured for **Vercel Services** via [`vercel.json`](./vercel.json), serving both the React frontend and Express API from one deployment and domain:

1. Import the repository at `vercel.com/new` and leave **Root Directory** as `./`.
2. Add the backend environment variables (from `server/.env.example`):
   - `MONGO_URI` — MongoDB Atlas connection string (replica set required for transactions)
   - `JWT_SECRET` — strong random secret for auth tokens
   - `CERT_SIGNING_SECRET` — strong random secret for HMAC certificate signing
   - `JWT_EXPIRES_IN` — optional (default `7d`)
3. Leave `PORT` and `VITE_API_URL` unset on Vercel.
4. Deploy and verify `https://<your-domain>/health` returns `{"status":"OK","service":"Orchestr API"}`.

---

## Demo Accounts

Password for all demo accounts: **`password123`**

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Admin** | `admin@orchestr.edu` | Catalog CRUD, assign in-charges, approvals, delete events, view analytics |
| **OSA Dean** | `dean@orchestr.edu` | Stage 2 final venue lock (`PENDING_OSA_DEAN` → `APPROVED_OPEN`), analytics |
| **Venue In-Charge** | `incharge@orchestr.edu` | Stage 1 approval (`PENDING_INCHARGE` → `PENDING_OSA_DEAN`) for assigned venues |
| **Club Organizer** | `organizer@orchestr.edu` | Book venues & gear (+15m buffer), door QR scanner, close events |
| **Student** | `student@orchestr.edu` | Browse events, review event dossier, register/waitlist, QR pass, PDF certificate |

---

## REST API Reference

### Auth & Users
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Student & organizer self-registration |
| `POST` | `/api/auth/login` | Public | Authenticate and return JWT + user |
| `GET` | `/api/auth/me` | Authenticated | Current user profile |
| `GET` | `/api/users?role=incharge` | Admin, Dean | List users (e.g., faculty in-charges) |

### Resource Catalog
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/resources?type=venue\|equipment` | Organizer, In-Charge, Dean, Admin | List campus venues & shared equipment |
| `GET` | `/api/resources/availability` | Organizer, In-Charge, Dean, Admin | Live available equipment counts for a time window |
| `GET` | `/api/resources/:venueId/schedule` | Organizer, In-Charge, Dean, Admin | Active holds & occupied slots for a venue/day |
| `POST` | `/api/resources` | Admin | Add venue or equipment item |
| `PATCH` | `/api/resources/:id` | Admin | Update capacity, in-charge, or active state |

### Bookings & Two-Stage Approvals
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings?status=...&scope=mine\|incharge` | Authenticated | Filtered bookings with seat stats |
| `GET` | `/api/bookings/:id` | Authenticated | Single booking detail |
| `POST` | `/api/bookings` | Organizer, Admin | Create provisional hold (+15m buffer & conflict check) |
| `PATCH` | `/api/bookings/:id/incharge-approve` | In-Charge, Admin | Stage 1 approval → `PENDING_OSA_DEAN` |
| `PATCH` | `/api/bookings/:id/dean-approve` | Dean, Admin | Stage 2 lock → `APPROVED_OPEN` |
| `PATCH` | `/api/bookings/:id/cancel-or-reject` | Organizer, In-Charge, Dean, Admin | Reject/cancel & release holds (cascades if open) |
| `PATCH` | `/api/bookings/:id/complete` | Organizer, Dean, Admin | Close event & flag unscanned seats as `NO_SHOW` |
| `DELETE` | `/api/bookings/:id` | Admin | Permanently delete booking and related records |

### Registrations, QR Check-In & Certificates
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:eventId/register` | Student | Atomic seat confirmation or FIFO waitlist |
| `GET` | `/api/registrations/me` | Student | Student's QR passes & waitlist positions |
| `PATCH` | `/api/registrations/:id/cancel` | Student | Cancel seat & auto-promote next waitlisted student |
| `GET` | `/api/events/:eventId/registrations` | Organizer, Dean, Admin | Live attendee roster |
| `POST` | `/api/events/:eventId/checkin` | Organizer, Dean, Admin | Single-use QR door check-in (`409` on duplicate) |
| `POST` | `/api/events/:eventId/registrations/:registrationId/manual-checkin` | Organizer, Dean, Admin | Audit-logged manual override check-in for confirmed attendees (`409` if already checked in) |
| `GET` | `/api/registrations/:id/certificate` | Student, Dean, Admin | Stream HMAC-signed A4 PDF certificate |
| `GET` | `/api/certificates/verify/:registrationId` | Public | Verify certificate authenticity via HMAC code |

### Analytics & Audit Trail
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics` | Dean, Admin | Turnout, no-show, waitlist conversion, venue hours & audit log |
