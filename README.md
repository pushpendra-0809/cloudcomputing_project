# CloudWise — Cloud Service Model and Cost Advisor

## 1. Project Overview
- **Project name:** CloudWise — Cloud Service Model and Cost Advisor
- **Student name:** Pushpendra Kumar Verma
- **University roll number:** `2500320100881`
- **Problem chosen:** Problem 2 — CloudWise
- **Summary:** Recommends cloud models, compares ABES Cloud monthly costs, and simulates 24-hour auto-scaling.

---

## 2. System Parameters
All system parameters and fictional ABES Cloud rate card values are stored in a **single config file**:
`backend/src/config/cloudConfig.js`

| Parameter | Value |
|---|---|
| Target utilisation | `70%` (`0.70`) per instance |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1 hour` (new instance serves traffic only from the next hour) |
| Billing month | `30 days` (`720 hours`) |
| Instances needed formula | `ceiling(req_per_sec ÷ (instance_capacity × 0.70))`, minimum `1` |

Transparent decision rules live in `backend/src/config/decisionRules.js` and are served live by `GET /api/config` to the **How We Decide** page.

---

## 3. Technical Architecture

```text
User / Evaluator Browser
         │
         ▼
┌────────────────────────────────────────────────────────┐
│ Frontend: React + Vite + Tailwind CSS + Recharts       │
│ Hosted on: Vercel Hobby (PaaS / Static Edge Hosting)   │
└────────────────────────┬───────────────────────────────┘
                         │ HTTPS REST API (CORS enabled)
                         ▼
┌────────────────────────────────────────────────────────┐
│ Backend: Node.js + Express (Stateless REST API)        │
│ Hosted on: Render Free Web Service (PaaS)              │
│  • GET  /health                                        │
│  • GET  /api/config                                    │
│  • POST /api/estimate                                  │
│  • GET / POST / DELETE /api/scenarios                  │
└────────────────────────┬───────────────────────────────┘
                         │ TLS Postgres Connection
                         ▼
┌────────────────────────────────────────────────────────┐
│ Database: Neon Postgres / Supabase Postgres            │
│ Hosted on: Managed Serverless Postgres (DBaaS / PaaS)  │
│  • Stores saved scenarios & computed JSON snapshots    │
└────────────────────────────────────────────────────────┘
```

| Layer | Platform | Service Model | Why Chosen |
|---|---|---|---|
| Frontend (UI) | Vercel Hobby | PaaS / Edge Hosting | Zero-cost static SPA deployment with HTTPS and automatic GitHub deploys |
| Backend (API) | Render Free | PaaS | Managed Node.js runtime, stateless REST API, automatic `/health` checks |
| Database | Neon / Supabase Postgres | PaaS (DBaaS) | Persistent free-tier Postgres so restarts/redeploys never lose saved scenarios |
| Object Storage | Not needed | — | CloudWise stores structured JSON scenarios only |
| Version Control | GitHub | SaaS | Public repository with steady commit history and CI/CD integration |

*Architecture diagram:* See [docs/architecture-diagram.svg](docs/architecture-diagram.svg) (open in a browser to export as PNG/PDF for the submission form).

---

## 4. Proof of Zero Cost
Free-tier services used:
- **Vercel Hobby** (Frontend hosting) — ₹0, no card
- **Render Free** (Backend web service, 750 hrs/month) — ₹0, no card
- **Neon Free** or **Supabase Free** (Postgres database for saved scenarios) — ₹0, no card
- **GitHub Free** (Public source repository) — ₹0, no card

> **Confirmation:** No credit or debit card was entered and no paid or pay-as-you-go plan was started on any platform.

---

## 5. Scaling to 800 Users
If all **800 students** access CloudWise simultaneously:
1. **What fails first:** On free-tier Render (single instance, limited RAM/CPU) and cold-starting serverless Postgres, concurrent requests first cause **cold-start latency** (Render sleeping after 15 min idle, Neon scaling to zero after 5 min idle) and then **HTTP request queuing / DB connection pool exhaustion** on `/api/scenarios` (pool max = 5).
2. **How the app handles stateless compute:** All recommendations, cost calculations, and 24-hour simulations in `POST /api/estimate` are **stateless and pure CPU calculations**, so horizontal instances share zero memory state.
3. **How elasticity would handle 800 concurrent users:**
   - Enable **horizontal auto-scaling** (multiple backend instances behind a load balancer) triggered at 70% CPU utilisation.
   - Use **serverless/CDN edge caching** for the static React bundle (Vercel Edge already handles 800+ concurrent static loads easily).
   - Add **Postgres connection pooling** (PgBouncer / Neon pooled endpoint) and read caching for `GET /api/config` and shared `/scenario/:id` snapshots.

---

## 6. Setup and API

### Free-Tier Deployment Instructions (No Card Required)
1. **Database (Neon or Supabase Free Postgres):**
   - Create a free project using your college email (no credit card).
   - Copy the Postgres connection string (`DATABASE_URL`). The table `scenarios` is created automatically on first request.
2. **Backend (Render Free Web Service):**
   - Create a new **Web Service** linked to your public GitHub repo (or use [render.yaml](render.yaml)).
   - Set **Root Directory** to `backend`, **Build Command** to `npm install`, **Start Command** to `npm start`, **Health Check Path** to `/health`.
   - Select **Free** plan only.
   - Add environment variables: `NODE_ENV=production`, `ROLL_NO=2500320100881`, `PROBLEM_NUMBER=2`, `DATABASE_URL=<neon-url>`, `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`.
3. **Frontend (Vercel Hobby):**
   - Import the same public GitHub repo on Vercel.
   - Set **Root Directory** to `frontend`, **Framework Preset** to `Vite`, **Build Command** to `npm run build`, **Output Directory** to `dist`.
   - Add environment variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`.
   - Deploy. ([frontend/vercel.json](frontend/vercel.json) already configures SPA rewrites so `/scenario/:id` works on reload.)

### Additional Documentation
- **Full API Reference:** [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- **Test Cases & Results:** [docs/TEST_CASES.md](docs/TEST_CASES.md)
- **Evaluator Demo Script & Viva Guide:** [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)

### Run Locally
```bash
# 1. Backend
cd backend
npm install
cp .env.example .env      # Set DATABASE_URL (optional for /api/estimate, required for /api/scenarios)
npm test                  # Run unit tests
npm run dev               # Runs on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env      # Leave VITE_API_BASE_URL empty to use Vite proxy
npm run dev               # Runs on http://localhost:5173
```

### Environment Variable Names (from `.env.example`)
**Backend (`backend/.env.example`):**
- `PORT`
- `NODE_ENV`
- `CORS_ORIGIN`
- `ROLL_NO`
- `PROBLEM_NUMBER`
- `GIT_COMMIT`
- `DATABASE_URL`

**Frontend (`frontend/.env.example`):**
- `VITE_API_BASE_URL`

### REST API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Returns `{ status, roll_no, problem, commit, database, timestamp }` |
| `GET` | `/api/config` | Returns system parameters, ABES Cloud rate card, templates, and decision rules |
| `POST` | `/api/estimate` | Validates workload JSON and returns recommendation, 30-day cost breakdown, mixed plan optimizer, 36-month break-even, and 24-hour simulation |
| `GET` | `/api/scenarios` | Lists saved scenarios from Postgres |
| `GET` | `/api/scenarios/:id` | Fetches a single saved scenario for `/scenario/:id` |
| `POST` | `/api/scenarios` | Saves a new scenario and returns its shareable ID |
| `DELETE` | `/api/scenarios/:id` | Deletes a saved scenario |

#### Sample `POST /api/estimate` Request
```json
{
  "users": 500,
  "hourlyTraffic": [20,15,10,10,15,30,80,150,300,450,480,440,360,420,460,400,300,200,120,80,50,35,25,20],
  "storageGb": 200,
  "dataOutGb": 100,
  "osLevelControl": false,
  "dataOnCampus": true,
  "vmSize": "medium",
  "applicationType": "erp-campus",
  "technicalExpertise": "medium",
  "infrastructureRequirements": "managed-platform",
  "budgetLevel": "medium",
  "securityLevel": "high",
  "communityShared": false
}
```

---

## 7. Important Links
- **Live Demo (Frontend):** https://cloudcomputing-project-chi.vercel.app
- **Health Endpoint (Backend):** https://cloudcomputing-project-d7s6.onrender.com/health
- **GitHub Repository:** https://github.com/pushpendra-0809/cloudcomputing_project
- **Demo Video (2–3 min):** _[Add unlisted YouTube / Google Drive link]_

---

## 8. Declaration
This project is my own individual work completed during the 48-hour Cloud Hackathon 2026 for Fundamental Cloud Computing (25VA302). I can explain every file, calculation, and design decision in this repository.

**AI tools used and what for:** _[Declare any AI tools used during development]_
