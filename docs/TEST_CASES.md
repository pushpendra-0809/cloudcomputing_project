# CloudWise Test Cases & Verified Results

Last automated run: `npm test` in `backend/` (Node.js built-in test runner `node:test`) and `npm run build` in `frontend/`.

---

## Automated Unit & HTTP API Tests (`14 / 14 Passed`)

| ID | Category | Test Case | Expected Result | Status |
|---|---|---|---|---|
| TC-01 | Health | `GET /health` | HTTP `200`, `roll_no: "2500320100881"`, `problem: 2`, non-empty `commit` | **PASS** |
| TC-02 | Config | `GET /api/config` | HTTP `200`, `targetUtilisation: 0.7`, `minInstances: 1`, `scaleUpDelayHours: 1`, exact ABES Cloud rates | **PASS** |
| TC-03 | Estimate API | `POST /api/estimate` (College ERP workload) | HTTP `200`, `PaaS` + `Hybrid`, 5 cost options, `storage: ₹1000`, `transfer: ₹1750`, 24h series, 37-point break-even | **PASS** |
| TC-04 | Validation | `POST /api/estimate` (invalid users, 3-hour array, negative storage) | HTTP `400`, `error: "Validation failed"` with field details | **PASS** |
| TC-05 | Error handling | `POST /api/estimate` (malformed JSON body) | HTTP `400`, `error: "Invalid JSON payload"` | **PASS** |
| TC-06 | CORS | Allowed Vercel origin vs unknown origin | Allowed origin gets `200` + `Access-Control-Allow-Origin`; unknown origin gets `403` | **PASS** |
| TC-07 | Routing | `GET /api/does-not-exist` | HTTP `404`, `error: "Route not found"` | **PASS** |
| TC-08 | DB Safety | `GET /api/scenarios` without `DATABASE_URL` | HTTP `503`, `code: "DB_NOT_CONFIGURED"` (no fake in-memory storage) | **PASS** |
| TC-09 | Simulator | Zero traffic for all 24 hours | Minimum `1` instance every hour, `0` SLA breaches, `0%` waste | **PASS** |
| TC-10 | Simulator | Sudden spike (50 → 200 req/s on VM Small) | Hour 1 serves `1` while needing `3` (**SLA breach**); Hour 2 serves `3` (no breach) | **PASS** |
| TC-11 | Rate Card Math | Flat `140 req/s`, `100` users, `100 GB` storage, `50 GB` egress (VM Medium) | On-Demand IaaS `₹6,210`; Reserved IaaS `₹3,906`; PaaS `₹9,090`; SaaS `₹15,000`; On-Premise `₹9,666.67` | **PASS** |
| TC-12 | Mixed Plan Bonus | Optimize Reserved base + On-Demand burst | Optimal total `<=` both all-on-demand and all-reserved | **PASS** |
| TC-13 | Recommendation | OS control → IaaS+Private; On-campus+spike → PaaS+Hybrid; Business app → SaaS+Public | Exact rule matches returned | **PASS** |
| TC-14 | Validator Unit | Reject wrong `hourlyTraffic` length & negative storage | `safeParse().success === false` | **PASS** |

---

## Frontend Build Verification

| ID | Check | Command | Result |
|---|---|---|---|
| FE-01 | Production bundle & Tailwind compile | `cd frontend && npm run build` | Verified (see final report below for latest build output) |
| FE-02 | Hardcoded `localhost` scan | `Select-String` across `frontend/src` & `backend/src` | **0** in `frontend/src`; only local dev fallbacks in `backend/src` (`CORS_ORIGIN` default and local DB SSL toggle) |
| FE-03 | Secrets / `.env` scan | Recursive file & regex check | **0** `.env` files, **0** hardcoded credentials |

---

## Manual Checks Pending User Environment (Not Yet Verified)

These items require your personal cloud accounts and a live browser session:
- [ ] Postgres CRUD (`POST /api/scenarios`, `GET /api/scenarios/:id`, `DELETE /api/scenarios/:id`, `/compare` page) with a live **Neon** or **Supabase** `DATABASE_URL`
- [ ] Deployed **Render** `/health` URL returning HTTP `200` with production Git commit SHA
- [ ] Deployed **Vercel** frontend communicating with Render backend over HTTPS with zero browser console errors
- [ ] Mobile viewport visual walkthrough in a real browser
