# CloudWise — 2 to 3 Minute Demo Video & Viva Guide

## Demo Video Script (2:30 min)

1. **Intro (0:00–0:20)**
   - Introduce yourself, roll number `2500320100881`, Problem 2 (**CloudWise**).
   - Briefly show the live Overview dashboard and the API Status pill in the sidebar showing `Online`, `Roll No`, `Problem #2`, and `DB: Connected`.

2. **Module 1: Cloud Service Advisor (0:20–0:55)**
   - Open `/advisor`.
   - Click **College ERP** template → show `PaaS` + `Hybrid` recommendation with dynamic reasons, advantages, limitations, and rule IDs.
   - Toggle **OS-level control needed** → click **Analyze Workload** → show recommendation switch to `IaaS`.
   - Click **View all decision rules** (`/how-we-decide`) to prove full transparency.

3. **Module 2: Cloud Cost Calculator (0:55–1:35)**
   - Open `/cost-calculator`.
   - Show the 5-model monthly breakdown with **Compute**, **Storage**, and **Transfer** separated using the exact ABES Cloud rate card.
   - Highlight the stacked bar chart, **Mixed Plan Optimizer** (bonus), and **36-Month Break-Even Chart** (bonus).
   - Mention **Export PDF** button.

4. **Module 3: 24-Hour Auto-scaling Simulator (1:35–2:10)**
   - Open `/simulator`.
   - Click **Run 24h Simulation** to step through the day.
   - Point out over-provisioning waste %, monthly savings vs fixed peak, CPU utilisation vs the **70%** target line, **SLA breach hours** caused by the **1-hour scale-up delay**, and the scaling events log.

5. **Saved Scenarios, Shareable URL & `/health` (2:10–2:30)**
   - Save a scenario, open its shareable `/scenario/:id` link, and show `/compare` comparing two scenarios side by side.
   - Open `<backend-url>/health` in a browser tab showing `{ status, roll_no, problem, commit }`.

---

## Quick Viva Cheat Sheet

- **Where are the system parameters & rate card?**
  `backend/src/config/cloudConfig.js` — single file, easy to edit live and redeploy.
- **How is the scaling formula implemented?**
  `needed = Math.max(1, Math.ceil(rps / (capacity * 0.70)))` inside `backend/src/services/scalingSimulatorService.js`.
- **How does the app handle 800 concurrent users?**
  Static React bundle is served from Vercel Edge CDN; `POST /api/estimate` is stateless pure computation so Render can scale horizontally; free-tier DB pool (`max: 5`) would be the first bottleneck and is solved with PgBouncer/Neon pooling + read caching.
- **What if the evaluator asks for a small live change?**
  Change `targetUtilisation` (e.g., `0.7` → `0.8`) or `scaleUpDelayHours` in `backend/src/config/cloudConfig.js`, commit, push, and watch Render/Vercel reflect it immediately.
