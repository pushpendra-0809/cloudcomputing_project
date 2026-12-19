# CloudWise REST API Documentation

Base URL (local): `http://localhost:5000`
Base URL (production): `https://<your-render-service>.onrender.com`

All endpoints accept and return `application/json`. Cross-origin requests are restricted to origins listed in `CORS_ORIGIN`.

---

## 1. `GET /health`
Mandatory hackathon health-check endpoint. Evaluators use this to verify uptime, roll number, problem number, and Git commit.

### Response (`200 OK`)
```json
{
  "status": "ok",
  "roll_no": "2500320100881",
  "problem": 2,
  "commit": "a1b2c3d",
  "database": "connected",
  "timestamp": "2026-12-19T18:00:00.000Z"
}
```
Possible values for `database`: `"connected"`, `"not_configured"`, `"disconnected"`.

---

## 2. `GET /api/config`
Returns the single source of truth used by the backend: hackathon metadata, system parameters, ABES Cloud rate card, workload templates, transparent decision rules, and model profiles.

### Response (`200 OK`)
```json
{
  "meta": { "rollNo": "2500320100881", "problem": 2, "appName": "CloudWise — Cloud Service Model and Cost Advisor" },
  "systemParameters": { "targetUtilisation": 0.7, "minInstances": 1, "scaleUpDelayHours": 1, "hoursPerDay": 24, "daysPerMonth": 30, "hoursPerMonth": 720 },
  "rateCard": { "...": "ABES Cloud rate card verbatim from Problem 2 PDF" },
  "templates": [ "..." ],
  "decisionRules": [ "..." ],
  "modelProfiles": { "..." }
}
```

---

## 3. `POST /api/estimate`
Validates the workload JSON and returns:
- `recommendation` (`serviceModel`, `deploymentModel`, `trafficMetrics`, `triggeredRules`)
- `costs` (30-day breakdown for On-Demand IaaS, Reserved IaaS, PaaS, SaaS, On-Premise + `vmComparison`, `mixedPlan`, `breakEven`, `simulations`)
- `simulation` (primary 24-hour auto-scaling simulation aligned to the recommended model)

### Request Body
```json
{
  "users": 1200,
  "hourlyTraffic": [15,10,8,8,12,25,60,140,290,420,460,440,360,430,470,410,320,210,140,95,70,50,30,20],
  "storageGb": 500,
  "dataOutGb": 350,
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

### Validation Rules
- `users`: integer, `>= 1`
- `hourlyTraffic`: array of **exactly 24** finite numbers, each `>= 0`
- `storageGb`, `dataOutGb`: finite numbers, `>= 0`
- `vmSize`: `"small" | "medium" | "large"`
- `applicationType`: `"off-the-shelf-business" | "web-app-api" | "custom-infrastructure" | "erp-campus" | "data-ml-pipeline" | "realtime-ecommerce"`
- `technicalExpertise`: `"low" | "medium" | "high"`
- `infrastructureRequirements`: `"minimal" | "managed-platform" | "full-control"`
- `budgetLevel`: `"low" | "medium" | "high"`
- `securityLevel`: `"standard" | "high" | "strict-compliance"`

### Error Responses
- `400 Bad Request` — Validation failed (`{ "error": "Validation failed", "details": [...] }`) or malformed JSON (`{ "error": "Invalid JSON payload" }`).
- `403 Forbidden` — Origin rejected by CORS policy.

---

## 4. Saved Scenarios (Cloud Postgres)
Requires `DATABASE_URL` pointing to a Neon or Supabase Postgres database. If unset, returns `503 Service Unavailable` with `{ "code": "DB_NOT_CONFIGURED" }`.

| Method | Endpoint | Purpose | Success Status |
|---|---|---|---|
| `GET` | `/api/scenarios` | List up to 100 saved scenarios | `200 OK` |
| `GET` | `/api/scenarios/:id` | Fetch a single scenario for `/scenario/:id` | `200 OK` / `404` |
| `POST` | `/api/scenarios` | Save `{ name, description?, workload }` | `201 Created` |
| `DELETE` | `/api/scenarios/:id` | Delete a saved scenario by ID | `200 OK` / `404` |

### `POST /api/scenarios` Example
```json
{
  "name": "ABES ERP Peak Day",
  "description": "1200 users, on-campus data, daytime traffic peak",
  "workload": { "...same schema as POST /api/estimate..." }
}
```
