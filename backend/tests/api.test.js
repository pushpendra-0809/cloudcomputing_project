import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.js";

let server;
let baseUrl;

before(async () => {
  process.env.CORS_ORIGIN = "https://cloudwise-demo.vercel.app";
  process.env.DATABASE_URL = "";
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("GET /health returns 200 with mandatory roll_no, problem, and commit", async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(body.roll_no, "2500320100881");
  assert.equal(body.problem, 2);
  assert.equal(typeof body.commit, "string");
  assert.ok(body.commit.length > 0);
  assert.equal(body.database, "not_configured");
});

test("GET /api/config exposes system parameters, rate card, templates, and rules", async () => {
  const res = await fetch(`${baseUrl}/api/config`);
  assert.equal(res.status, 200);
  const cfg = await res.json();
  assert.equal(cfg.systemParameters.targetUtilisation, 0.7);
  assert.equal(cfg.systemParameters.minInstances, 1);
  assert.equal(cfg.systemParameters.scaleUpDelayHours, 1);
  assert.equal(cfg.rateCard.iaas.small.hourlyRate, 4);
  assert.equal(cfg.rateCard.iaas.medium.hourlyRate, 8);
  assert.equal(cfg.rateCard.iaas.large.hourlyRate, 16);
  assert.equal(cfg.rateCard.paas.hourlyRate, 6);
  assert.equal(cfg.rateCard.saas.monthlyPerUser, 150);
  assert.ok(cfg.decisionRules.length >= 10);
  assert.ok(cfg.templates.length >= 4);
});

test("POST /api/estimate returns complete recommendation, cost breakdown, and simulation", async () => {
  const payload = {
    users: 1200,
    hourlyTraffic: [
      15, 10, 8, 8, 12, 25, 60, 140, 290, 420, 460, 440,
      360, 430, 470, 410, 320, 210, 140, 95, 70, 50, 30, 20,
    ],
    storageGb: 500,
    dataOutGb: 350,
    osLevelControl: false,
    dataOnCampus: true,
    vmSize: "medium",
    applicationType: "erp-campus",
    technicalExpertise: "medium",
    infrastructureRequirements: "managed-platform",
    budgetLevel: "medium",
    securityLevel: "high",
    communityShared: false,
  };

  const res = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(res.status, 200);
  const data = await res.json();

  assert.equal(data.recommendation.serviceModel.recommended, "PaaS");
  assert.equal(data.recommendation.deploymentModel.recommended, "Hybrid");
  assert.equal(data.costs.options.length, 5);
  assert.equal(data.costs.sharedResources.storageCost, 1000); // 500 * 2
  assert.equal(data.costs.sharedResources.transferCost, 1750); // 350 * 5
  assert.equal(data.simulation.hourly.length, 24);
  assert.equal(data.costs.breakEven.series.length, 37); // M0..M36
  assert.ok(data.costs.mixedPlan.optimal.total > 0);
});

test("POST /api/estimate rejects invalid payload with 400", async () => {
  const res = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ users: -5, hourlyTraffic: [1, 2, 3], storageGb: -1 }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.error, "Validation failed");
  assert.ok(Array.isArray(data.details) && data.details.length > 0);
});

test("POST /api/estimate handles malformed JSON with 400", async () => {
  const res = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{bad json",
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.error, "Invalid JSON payload");
});

test("CORS allows configured Vercel origin and rejects unknown origin with 403", async () => {
  const allowed = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://cloudwise-demo.vercel.app" },
  });
  assert.equal(allowed.status, 200);
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "https://cloudwise-demo.vercel.app"
  );

  const denied = await fetch(`${baseUrl}/health`, {
    headers: { Origin: "https://malicious-example.com" },
  });
  assert.equal(denied.status, 403);
});

test("Unknown API route returns 404 JSON", async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const data = await res.json();
  assert.equal(data.error, "Route not found");
});

test("GET /api/scenarios returns 503 clearly when DATABASE_URL is not configured", async () => {
  const res = await fetch(`${baseUrl}/api/scenarios`);
  assert.equal(res.status, 503);
  const data = await res.json();
  assert.equal(data.code, "DB_NOT_CONFIGURED");
});
