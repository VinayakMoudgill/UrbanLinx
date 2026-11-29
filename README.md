# UrbanLinx

Local services marketplace connecting customers with neighborhood vendors.
Built by Team Sentinels, TIET.

**Stack:** Next.js 14 + TypeScript + Tailwind (frontend) · Express + TypeScript + Sequelize + MySQL (backend) · Leaflet + OpenStreetMap (maps) · Razorpay (payments) · Vercel + Render (deployment)

```
UrbanLinx/
├── backend/     Express REST API
├── frontend/    Next.js app
├── render.yaml  Render blueprint for the API
└── README.md
```

## Roles

| Role     | Can do                                                                 |
|----------|------------------------------------------------------------------------|
| Customer | Register, browse, order products / request services, track, pay, review |
| Vendor   | Register business, manage offerings, approve / reject / complete orders |
| Admin    | Verify vendors, manage users & categories, view analytics               |

Order lifecycle: `PENDING → APPROVED → COMPLETED`, or `PENDING → REJECTED` (vendor), `PENDING → CANCELLED` (customer). Transitions are enforced server-side.

## Local setup

### 1. MySQL

```sql
CREATE DATABASE urbanlinx;
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # fill in DB creds; Razorpay keys optional
npm install
npm run seed              # creates admin, demo vendors, categories, offerings
npm run dev               # http://localhost:5000
```

Seed accounts (password after the slash):

- Admin: `admin@urbanlinx.local / admin123`
- Vendor: `ravi@urbanlinx.local / vendor123` (also `sharma@`, `sparkfix@`)
- Customer: `customer@urbanlinx.local / customer123`

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                  # http://localhost:3000
```

### 4. Chatbot (optional)

A floating assistant ("Linx") on every page answers questions about vendors, offerings, how ordering and payment work, and, for logged-in users, their own orders. It uses Google's Gemini API (free tier; `gemini-3.5-flash-lite` with automatic fallback to other models when it is busy) and reads the live catalog from MySQL on each message.

Get a free key at https://aistudio.google.com/apikey, set `GEMINI_API_KEY` in `backend/.env` and restart the backend. Without a key the widget still opens but replies with a "not configured" message. Endpoint: `POST /api/chat` (guests allowed, limited to 20 messages per minute).

## API overview

All routes are prefixed with `/api`. Auth uses a short-lived JWT access token (`Authorization: Bearer`) plus a refresh token in an HttpOnly cookie (`POST /auth/refresh`).

| Method | Route                          | Who       |
|--------|--------------------------------|-----------|
| POST   | /auth/register, /auth/login    | public    |
| POST   | /auth/refresh, /auth/logout    | public    |
| GET/PUT| /auth/me                       | any user  |
| GET    | /categories                    | public    |
| POST/PUT/DELETE | /categories[/:id]     | admin     |
| GET    | /vendors, /vendors/:id, /vendors/:id/reviews | public |
| POST   | /vendors/register              | customer  |
| GET/PUT| /vendors/me                    | vendor    |
| GET    | /offerings, /offerings/:id     | public    |
| POST/PUT/DELETE | /offerings[/:id]      | vendor (owner) |
| POST   | /orders                        | customer / vendor (not own offerings) |
| GET    | /orders/mine                   | customer  |
| GET    | /orders/vendor                 | vendor    |
| GET    | /orders/:id                    | owner / vendor / admin |
| PATCH  | /orders/:id/status             | customer / vendor (state machine) |
| POST   | /orders/:id/pay, /orders/:id/verify-payment | customer (Razorpay, after approval) |
| POST   | /reviews                       | order owner (completed order, once) |
| GET    | /admin/users, /admin/vendors, /admin/analytics | admin |
| PATCH  | /admin/vendors/:id/verify      | admin     |
| DELETE | /admin/users/:id               | admin (also removes the user's vendor profile, offerings, orders, reviews) |

## Deployment

### Database
Provision a MySQL instance (PlanetScale, Aiven, Railway, AWS RDS, etc.). Note host, port, db name, user, password. Set `DB_SSL=true` if the provider requires TLS.

### Backend → Render
1. Push this repo to GitHub.
2. Render → **New → Blueprint**, select the repo. It picks up `render.yaml`.
3. Fill in the env vars marked `sync: false` (DB creds, `CLIENT_URL`, Razorpay keys).
4. After first deploy, run the seed once from Render's Shell: `npm run seed`.

### Frontend → Vercel
1. Vercel → **New Project**, import the repo, set **Root Directory** to `frontend`.
2. Env vars:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com/api`
3. Deploy. Then set `CLIENT_URL` on Render to the Vercel URL so CORS + cookies work.

Cookies are `SameSite=None; Secure` in production so the refresh token works cross-domain between Vercel and Render.

### Razorpay
Create a Razorpay account, generate test keys, set `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` on the backend. Payment is offered once an order is `APPROVED`. Without keys, the API returns 503 on `/pay` and the rest of the app works normally.

### Maps
Leaflet with OpenStreetMap tiles — no API key required. Vendors drop a pin on the map when registering (or from the dashboard profile); customers see all vendors on the browse map and each vendor's location on its page.

## Verification

```bash
cd backend && npm run typecheck
cd frontend && npm run typecheck && npm run build
```

## Future scope
Pagination, address book, offering image uploads, notifications.
