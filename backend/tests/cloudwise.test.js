import test from "node:test";
import assert from "node:assert/strict";
import { runScalingSimulation } from "../src/services/scalingSimulatorService.js";
import { calculateMonthlyCosts } from "../src/services/costCalculatorService.js";
import { recommendCloudModels } from "../src/services/recommendationService.js";
import { workloadSchema } from "../src/middleware/validateWorkload.js";

test("Zero traffic enforces minimum 1 instance at every hour with no SLA breaches", () => {
  const sim = runScalingSimulation({
    hourlyTraffic: new Array(24).fill(0),
    instanceCapacity: 200,
    hourlyRate: 8,
    label: "VM Medium",
  });

  assert.equal(sim.summary.fixedPeakInstances, 1);
  assert.equal(sim.summary.elasticInstanceHours, 24);
  assert.equal(sim.summary.overProvisioningWastePct, 0);
  assert.equal(sim.summary.slaBreachCount, 0);
  assert.equal(sim.summary.monthlyElasticCost, 24 * 8 * 30);
});

test("1-hour scale-up delay creates an SLA breach during sudden spike", () => {
  // Capacity 100 req/s * 0.70 = 70 req/s effective per instance
  // Hour 0: 50 req/s -> 1 instance
  // Hour 1: 200 req/s -> needs ceil(200/70) = 3 instances; still serving 1 -> BREACH
  // Hour 2: 200 req/s -> 3 instances matured -> NO breach
  const traffic = new Array(24).fill(50);
  traffic[1] = 200;
  traffic[2] = 200;

  const sim = runScalingSimulation({
    hourlyTraffic: traffic,
    instanceCapacity: 100,
    hourlyRate: 4,
    label: "VM Small",
  });

  assert.equal(sim.hourly[0].neededInstances, 1);
  assert.equal(sim.hourly[1].neededInstances, 3);
  assert.equal(sim.hourly[1].servingInstances, 1);
  assert.equal(sim.hourly[1].isSlaBreach, true);
  assert.equal(sim.hourly[2].servingInstances, 3);
  assert.equal(sim.hourly[2].isSlaBreach, false);
  assert.equal(sim.summary.slaBreachCount, 1);
  assert.equal(sim.slaBreachHours[0].hour, 1);
});

test("ABES Cloud rate card math matches PDF verbatim for flat 140 req/s", () => {
  // At 140 req/s flat:
  // VM Medium (200 * 0.70 = 140) -> 1 instance every hour!
  // On-Demand IaaS: 1 * 24 * 8 * 30 = 5760 compute + 100*2 storage + 50*5 transfer = 5760 + 200 + 250 = 6210
  // Reserved IaaS: 1 * (8 * 0.60) * 720 = 3456 compute + 200 + 250 = 3906
  // PaaS (150 * 0.70 = 105) -> ceil(140/105) = 2 instances -> 2 * 24 * 6 * 30 = 8640 + 450 = 9090
  // SaaS: 100 users * 150 = 15000
  // On-Premise (400 * 0.70 = 280) -> 1 server -> 240000/36 + 3000 = 9666.67
  const costs = calculateMonthlyCosts({
    users: 100,
    hourlyTraffic: new Array(24).fill(140),
    storageGb: 100,
    dataOutGb: 50,
    vmSize: "medium",
  });

  const byId = Object.fromEntries(costs.options.map((o) => [o.id, o]));
  assert.equal(byId["on-demand-iaas"].compute, 5760);
  assert.equal(byId["on-demand-iaas"].storage, 200);
  assert.equal(byId["on-demand-iaas"].transfer, 250);
  assert.equal(byId["on-demand-iaas"].total, 6210);

  assert.equal(byId["reserved-iaas"].compute, 3456);
  assert.equal(byId["reserved-iaas"].total, 3906);

  assert.equal(byId["paas"].compute, 8640);
  assert.equal(byId["paas"].total, 9090);

  assert.equal(byId["saas"].total, 15000);
  assert.equal(byId["on-premise"].compute, 9666.67);
});

test("Mixed plan optimizer is never more expensive than pure on-demand or pure reserved", () => {
  const traffic = [
    20, 20, 20, 20, 20, 50, 100, 200, 400, 500, 600, 550,
    450, 400, 350, 300, 250, 200, 150, 100, 60, 40, 25, 20,
  ];
  const costs = calculateMonthlyCosts({
    users: 500,
    hourlyTraffic: traffic,
    storageGb: 200,
    dataOutGb: 100,
    vmSize: "medium",
  });
  const opt = costs.mixedPlan.optimal.total;
  const allOnDemand = costs.mixedPlan.candidates[0].total;
  const allReserved =
    costs.mixedPlan.candidates[costs.mixedPlan.candidates.length - 1].total;

  assert.ok(opt <= allOnDemand);
  assert.ok(opt <= allReserved);
});

test("Recommendation engine routes rules accurately", () => {
  // OS control -> IaaS
  const iaasRec = recommendCloudModels({
    applicationType: "data-ml-pipeline",
    users: 50,
    hourlyTraffic: new Array(24).fill(100),
    osLevelControl: true,
    dataOnCampus: false,
    technicalExpertise: "high",
    infrastructureRequirements: "full-control",
    budgetLevel: "high",
    securityLevel: "high",
    communityShared: false,
  });
  assert.equal(iaasRec.serviceModel.recommended, "IaaS");
  assert.equal(iaasRec.deploymentModel.recommended, "Private");

  // Data on campus + spiky traffic -> Hybrid
  const spiky = new Array(24).fill(50);
  spiky[12] = 500;
  const hybridRec = recommendCloudModels({
    applicationType: "erp-campus",
    users: 1000,
    hourlyTraffic: spiky,
    osLevelControl: false,
    dataOnCampus: true,
    technicalExpertise: "medium",
    infrastructureRequirements: "managed-platform",
    budgetLevel: "medium",
    securityLevel: "high",
    communityShared: false,
  });
  assert.equal(hybridRec.serviceModel.recommended, "PaaS");
  assert.equal(hybridRec.deploymentModel.recommended, "Hybrid");

  // Off-the-shelf business app -> SaaS + Public
  const saasRec = recommendCloudModels({
    applicationType: "off-the-shelf-business",
    users: 40,
    hourlyTraffic: new Array(24).fill(20),
    osLevelControl: false,
    dataOnCampus: false,
    technicalExpertise: "low",
    infrastructureRequirements: "minimal",
    budgetLevel: "low",
    securityLevel: "standard",
    communityShared: false,
  });
  assert.equal(saasRec.serviceModel.recommended, "SaaS");
  assert.equal(saasRec.deploymentModel.recommended, "Public");
});

test("Validator rejects wrong hourlyTraffic length and negative storage", () => {
  const bad = workloadSchema.safeParse({
    users: 100,
    hourlyTraffic: [10, 20, 30], // only 3 instead of 24
    storageGb: -5,
    dataOutGb: 10,
  });
  assert.equal(bad.success, false);
});
