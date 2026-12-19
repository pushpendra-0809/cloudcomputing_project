import { RATE_CARD, SYSTEM_PARAMETERS } from "../config/cloudConfig.js";
import { runScalingSimulation } from "./scalingSimulatorService.js";

/**
 * Calculates 30-day monthly costs across all 5 ABES Cloud options
 * with compute, storage, and data transfer shown separately.
 * Also computes bonus analytics:
 *  - Mixed Plan Optimizer (Reserved base + On-Demand burst)
 *  - 36-Month On-Premise vs Cloud Break-Even Analysis
 */
export function calculateMonthlyCosts(workload) {
  const {
    users,
    hourlyTraffic,
    storageGb,
    dataOutGb,
    vmSize = "medium",
  } = workload;

  const { daysPerMonth, hoursPerMonth, targetUtilisation, minInstances } =
    SYSTEM_PARAMETERS;

  const selectedVm = RATE_CARD.iaas[vmSize] || RATE_CARD.iaas.medium;
  const storageCost = round2(storageGb * RATE_CARD.storage.monthlyPerGb);
  const transferCost = round2(dataOutGb * RATE_CARD.dataTransferOut.perGb);

  // 1. On-Demand IaaS (elastic over 24h curve × 30 days)
  const iaasSimulation = runScalingSimulation({
    hourlyTraffic,
    instanceCapacity: selectedVm.capacityRps,
    hourlyRate: selectedVm.hourlyRate,
    label: selectedVm.name,
  });

  const onDemandIaasCompute = iaasSimulation.summary.monthlyElasticCost;
  const onDemandIaas = {
    id: "on-demand-iaas",
    name: `On-Demand ${selectedVm.name}`,
    category: "IaaS",
    specs: `${selectedVm.specs} · ₹${selectedVm.hourlyRate}/hr · ${selectedVm.capacityRps} req/s`,
    instancesPeak: iaasSimulation.summary.fixedPeakInstances,
    compute: onDemandIaasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(onDemandIaasCompute + storageCost + transferCost),
    notes: "Elastic hourly scaling across 30 days (with 1-hour scale-up delay).",
  };

  // 2. Reserved IaaS (40% off, charged for all 720 hours for peak instances)
  const reservedHourlyRate = round2(
    selectedVm.hourlyRate * (1 - RATE_CARD.reservedIaas.discountFraction)
  );
  const reservedInstances = iaasSimulation.summary.fixedPeakInstances;
  const reservedIaasCompute = round2(
    reservedInstances *
      reservedHourlyRate *
      RATE_CARD.reservedIaas.billedHoursPerMonth
  );
  const reservedIaas = {
    id: "reserved-iaas",
    name: `Reserved ${selectedVm.name}`,
    category: "IaaS",
    specs: `${reservedInstances} inst × ₹${reservedHourlyRate}/hr (40% off) × ${hoursPerMonth}h`,
    instancesPeak: reservedInstances,
    compute: reservedIaasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(reservedIaasCompute + storageCost + transferCost),
    notes: "40% discount committed for all 720 hours/month.",
  };

  // 3. PaaS App Instance (₹6/hr, 150 req/s, scales 1 instance at a time)
  const paasSimulation = runScalingSimulation({
    hourlyTraffic,
    instanceCapacity: RATE_CARD.paas.capacityRps,
    hourlyRate: RATE_CARD.paas.hourlyRate,
    label: RATE_CARD.paas.name,
  });
  const paasCompute = paasSimulation.summary.monthlyElasticCost;
  const paas = {
    id: "paas",
    name: "PaaS App Instances",
    category: "PaaS",
    specs: `₹${RATE_CARD.paas.hourlyRate}/hr · ${RATE_CARD.paas.capacityRps} req/s per instance`,
    instancesPeak: paasSimulation.summary.fixedPeakInstances,
    compute: paasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(paasCompute + storageCost + transferCost),
    notes: "Managed platform scaling 1 instance at a time; zero OS maintenance.",
  };

  // 4. SaaS Subscription (₹150/user/month, unlimited capacity)
  const saasCompute = round2(users * RATE_CARD.saas.monthlyPerUser);
  const saas = {
    id: "saas",
    name: "SaaS Subscription",
    category: "SaaS",
    specs: `${users} users × ₹${RATE_CARD.saas.monthlyPerUser}/user/month · Unlimited capacity`,
    instancesPeak: 0,
    compute: saasCompute,
    storage: 0,
    transfer: 0,
    total: saasCompute,
    notes: "Per-user subscription; storage & standard bandwidth bundled by vendor.",
  };

  // 5. On-Premise Server (= VM Large, 400 req/s)
  const peakRps = Math.max(...hourlyTraffic);
  const onPremServers = Math.max(
    minInstances,
    Math.ceil(peakRps / (RATE_CARD.onPremise.capacityRps * targetUtilisation))
  );
  const onPremMonthlyCapex = round2(
    (onPremServers * RATE_CARD.onPremise.oneTimeCost) /
      RATE_CARD.onPremise.amortizationMonths
  );
  const onPremMonthlyOpex = round2(
    onPremServers * RATE_CARD.onPremise.monthlyPowerAndUpkeep
  );
  const onPremCompute = round2(onPremMonthlyCapex + onPremMonthlyOpex);
  const onPremise = {
    id: "on-premise",
    name: "On-Premise Server(s)",
    category: "On-Premise",
    specs: `${onPremServers} server(s) (= VM Large, ${RATE_CARD.onPremise.capacityRps} req/s) · ₹${RATE_CARD.onPremise.oneTimeCost.toLocaleString("en-IN")} / 36 mo + ₹${RATE_CARD.onPremise.monthlyPowerAndUpkeep.toLocaleString("en-IN")}/mo`,
    instancesPeak: onPremServers,
    compute: onPremCompute,
    capexAmortized: onPremMonthlyCapex,
    powerAndUpkeep: onPremMonthlyOpex,
    storage: 0,
    transfer: 0,
    total: onPremCompute,
    notes: "Amortized over 36 months + power & upkeep. Local storage & campus LAN assumed.",
  };

  // Bonus 1: Mixed Plan Optimizer (Reserved base + On-Demand peak) for selected VM
  const mixedPlan = findCheapestMixedPlan({
    hourlyNeeded: iaasSimulation.hourly.map((h) => h.neededInstances),
    onDemandHourlyRate: selectedVm.hourlyRate,
    reservedHourlyRate,
    daysPerMonth,
    hoursPerMonth,
    storageCost,
    transferCost,
    vmName: selectedVm.name,
  });

  // Also compare all 3 IaaS VM sizes (On-Demand vs Reserved) for transparency
  const vmComparison = Object.values(RATE_CARD.iaas).map((vm) => {
    const sim = runScalingSimulation({
      hourlyTraffic,
      instanceCapacity: vm.capacityRps,
      hourlyRate: vm.hourlyRate,
      label: vm.name,
    });
    const resRate = round2(
      vm.hourlyRate * (1 - RATE_CARD.reservedIaas.discountFraction)
    );
    const resCompute = round2(
      sim.summary.fixedPeakInstances * resRate * hoursPerMonth
    );
    return {
      vmId: vm.id,
      name: vm.name,
      specs: vm.specs,
      hourlyRate: vm.hourlyRate,
      capacityRps: vm.capacityRps,
      peakInstances: sim.summary.fixedPeakInstances,
      onDemandTotal: round2(
        sim.summary.monthlyElasticCost + storageCost + transferCost
      ),
      reservedTotal: round2(resCompute + storageCost + transferCost),
      onDemandCompute: sim.summary.monthlyElasticCost,
      reservedCompute: resCompute,
      slaBreachCount: sim.summary.slaBreachCount,
    };
  });

  const options = [onDemandIaas, reservedIaas, paas, saas, onPremise];
  const cheapestOption = [...options].sort((a, b) => a.total - b.total)[0];
  const cloudOptions = [onDemandIaas, reservedIaas, paas, saas];
  const cheapestCloud = [...cloudOptions].sort((a, b) => a.total - b.total)[0];

  // Bonus 2: 36-Month Break-Even Analysis (On-Premise upfront + monthly upkeep vs cheapest cloud)
  const breakEven = calculateBreakEven({
    onPremServers,
    cheapestCloudMonthly: cheapestCloud.total,
    cheapestCloudName: cheapestCloud.name,
    onDemandIaasMonthly: onDemandIaas.total,
    paasMonthly: paas.total,
  });

  return {
    selectedVm,
    unitRates: {
      storagePerGb: RATE_CARD.storage.monthlyPerGb,
      dataTransferOutPerGb: RATE_CARD.dataTransferOut.perGb,
      reservedDiscountPct: Math.round(
        RATE_CARD.reservedIaas.discountFraction * 100
      ),
      paasHourlyRate: RATE_CARD.paas.hourlyRate,
      saasPerUserMonth: RATE_CARD.saas.monthlyPerUser,
    },
    sharedResources: {
      storageGb,
      dataOutGb,
      storageCost,
      transferCost,
    },
    options,
    cheapestOptionId: cheapestOption.id,
    cheapestOptionName: cheapestOption.name,
    cheapestOptionTotal: cheapestOption.total,
    cheapestCloudName: cheapestCloud.name,
    cheapestCloudTotal: cheapestCloud.total,
    vmComparison,
    mixedPlan,
    breakEven,
    simulations: {
      iaas: iaasSimulation,
      paas: paasSimulation,
    },
  };
}

function findCheapestMixedPlan({
  hourlyNeeded,
  onDemandHourlyRate,
  reservedHourlyRate,
  daysPerMonth,
  hoursPerMonth,
  storageCost,
  transferCost,
  vmName,
}) {
  const maxInstances = Math.max(...hourlyNeeded);
  const candidates = [];

  for (let reservedCount = 0; reservedCount <= maxInstances; reservedCount++) {
    const reservedCompute = round2(
      reservedCount * reservedHourlyRate * hoursPerMonth
    );
    const dailyBurstHours = hourlyNeeded.reduce(
      (sum, needed) => sum + Math.max(0, needed - reservedCount),
      0
    );
    const onDemandCompute = round2(
      dailyBurstHours * onDemandHourlyRate * daysPerMonth
    );
    const totalCompute = round2(reservedCompute + onDemandCompute);
    const total = round2(totalCompute + storageCost + transferCost);

    candidates.push({
      reservedInstances: reservedCount,
      maxBurstInstances: Math.max(0, maxInstances - reservedCount),
      reservedCompute,
      onDemandCompute,
      compute: totalCompute,
      storage: storageCost,
      transfer: transferCost,
      total,
    });
  }

  const optimal = [...candidates].sort((a, b) => a.total - b.total)[0];
  const allOnDemand = candidates[0];
  const allReserved = candidates[candidates.length - 1];

  return {
    vmName,
    optimal,
    savingsVsAllOnDemand: round2(allOnDemand.total - optimal.total),
    savingsVsAllReserved: round2(allReserved.total - optimal.total),
    candidates,
  };
}

function calculateBreakEven({
  onPremServers,
  cheapestCloudMonthly,
  cheapestCloudName,
  onDemandIaasMonthly,
  paasMonthly,
}) {
  const upfrontCost = onPremServers * RATE_CARD.onPremise.oneTimeCost;
  const monthlyUpkeep =
    onPremServers * RATE_CARD.onPremise.monthlyPowerAndUpkeep;

  const series = [];
  let breakEvenMonth = null;

  for (let month = 0; month <= 36; month++) {
    const onPremCumulative = round2(upfrontCost + monthlyUpkeep * month);
    const bestCloudCumulative = round2(cheapestCloudMonthly * month);
    const onDemandCumulative = round2(onDemandIaasMonthly * month);
    const paasCumulative = round2(paasMonthly * month);

    if (
      breakEvenMonth === null &&
      month > 0 &&
      onPremCumulative <= bestCloudCumulative
    ) {
      breakEvenMonth = month;
    }

    series.push({
      month,
      label: `M${month}`,
      onPremise: onPremCumulative,
      bestCloud: bestCloudCumulative,
      onDemandIaas: onDemandCumulative,
      paas: paasCumulative,
    });
  }

  return {
    upfrontCost: round2(upfrontCost),
    monthlyUpkeep: round2(monthlyUpkeep),
    onPremServers,
    comparedAgainst: cheapestCloudName,
    cheapestCloudMonthly,
    breakEvenMonth,
    message:
      breakEvenMonth !== null
        ? `On-premise becomes cheaper than ${cheapestCloudName} in Month ${breakEvenMonth} (assuming ₹${upfrontCost.toLocaleString(
            "en-IN"
          )} upfront + ₹${monthlyUpkeep.toLocaleString("en-IN")}/month upkeep).`
        : `${cheapestCloudName} stays cheaper than on-premise across the entire 36-month period.`,
    series,
  };
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}
