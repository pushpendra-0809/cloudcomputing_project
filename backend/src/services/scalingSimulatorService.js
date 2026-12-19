import { SYSTEM_PARAMETERS } from "../config/cloudConfig.js";

/**
 * Pure 24-hour auto-scaling simulator following the exact CloudWise rules:
 *   needed(h) = max(minInstances, ceil(rps(h) / (capacity * targetUtilisation)))
 *   scale-up delay = 1 hour (a new instance serves traffic only from the next hour)
 */
export function runScalingSimulation({
  hourlyTraffic,
  instanceCapacity,
  hourlyRate,
  label = "Instance",
}) {
  const {
    targetUtilisation,
    minInstances,
    scaleUpDelayHours,
    daysPerMonth,
  } = SYSTEM_PARAMETERS;

  const effectiveCapacityPerInstance = instanceCapacity * targetUtilisation;

  const neededByHour = hourlyTraffic.map((rps) => {
    const safeRps = Math.max(0, Number(rps) || 0);
    if (safeRps === 0) return minInstances;
    return Math.max(minInstances, Math.ceil(safeRps / effectiveCapacityPerInstance));
  });

  const fixedPeakInstances = Math.max(...neededByHour);
  const peakRps = Math.max(...hourlyTraffic);
  const avgRps =
    hourlyTraffic.reduce((sum, val) => sum + val, 0) / hourlyTraffic.length;

  let activeInstances = neededByHour[0];
  let pendingTargets = []; // { target, matureAt }
  const scalingEvents = [];
  const hourly = [];
  const slaBreachHours = [];

  for (let hour = 0; hour < hourlyTraffic.length; hour++) {
    const rps = Math.max(0, Number(hourlyTraffic[hour]) || 0);
    const needed = neededByHour[hour];

    // Activate any scale-up requests that finished warming up by this hour
    const maturing = pendingTargets.filter((p) => p.matureAt <= hour);
    pendingTargets = pendingTargets.filter((p) => p.matureAt > hour);
    if (maturing.length > 0) {
      const highestMatured = Math.max(...maturing.map((p) => p.target));
      if (highestMatured > activeInstances) {
        activeInstances = highestMatured;
      }
    }

    let servingInstances = activeInstances;
    let hourEvent = null;

    if (hour > 0) {
      if (needed > activeInstances) {
        // Trigger scale-up; new instances only serve traffic starting after scaleUpDelayHours
        const existingMaxPending = pendingTargets.reduce(
          (max, p) => Math.max(max, p.target),
          activeInstances
        );
        if (needed > existingMaxPending) {
          const event = {
            hour,
            hourLabel: formatHour(hour),
            type: "scale_up",
            from: activeInstances,
            to: needed,
            effectiveHour: hour + scaleUpDelayHours,
            effectiveHourLabel:
              hour + scaleUpDelayHours < 24
                ? formatHour(hour + scaleUpDelayHours)
                : "Next day 00:00",
            reason: `Traffic (${rps} req/s) exceeded ${activeInstances} instance(s) at ${Math.round(
              targetUtilisation * 100
            )}% target utilisation; ${needed} needed.`,
          };
          scalingEvents.push(event);
          hourEvent = "scale_up";
          pendingTargets.push({
            target: needed,
            matureAt: hour + scaleUpDelayHours,
          });
        }
        // Serving remains at current activeInstances during the delay hour
        servingInstances = activeInstances;
      } else if (needed < activeInstances) {
        // Scale down immediately and drop obsolete higher pending scale-ups
        const event = {
          hour,
          hourLabel: formatHour(hour),
          type: "scale_down",
          from: activeInstances,
          to: needed,
          effectiveHour: hour,
          effectiveHourLabel: formatHour(hour),
          reason: `Traffic (${rps} req/s) dropped; ${needed} instance(s) sufficient.`,
        };
        scalingEvents.push(event);
        hourEvent = "scale_down";
        pendingTargets = pendingTargets.filter((p) => p.target <= needed);
        activeInstances = needed;
        servingInstances = activeInstances;
      }
    }

    const effectiveCapacity = servingInstances * effectiveCapacityPerInstance;
    const rawCapacity = servingInstances * instanceCapacity;
    const isSlaBreach = servingInstances < needed;
    const unservedRps = isSlaBreach
      ? round2(Math.max(0, rps - effectiveCapacity))
      : 0;
    const rawCpuUtilizationPct =
      rawCapacity > 0 ? round2((rps / rawCapacity) * 100) : 0;
    const cpuUtilizationPct = Math.min(100, rawCpuUtilizationPct);
    const hourlyElasticCost = round2(servingInstances * hourlyRate);
    const hourlyFixedPeakCost = round2(fixedPeakInstances * hourlyRate);

    if (isSlaBreach) {
      slaBreachHours.push({
        hour,
        hourLabel: formatHour(hour),
        rps,
        neededInstances: needed,
        servingInstances,
        effectiveCapacity: round2(effectiveCapacity),
        deficitRps: unservedRps,
        shortfallInstances: needed - servingInstances,
      });
    }

    hourly.push({
      hour,
      hourLabel: formatHour(hour),
      rps,
      neededInstances: needed,
      servingInstances,
      fixedPeakInstances,
      effectiveCapacity: round2(effectiveCapacity),
      rawCapacity: round2(rawCapacity),
      cpuUtilizationPct,
      rawCpuUtilizationPct,
      targetUtilisationPct: Math.round(targetUtilisation * 100),
      isSlaBreach,
      unservedRps,
      event: hourEvent,
      hourlyElasticCost,
      hourlyFixedPeakCost,
    });
  }

  const elasticInstanceHours = hourly.reduce(
    (sum, h) => sum + h.servingInstances,
    0
  );
  const neededInstanceHours = neededByHour.reduce((sum, n) => sum + n, 0);
  const fixedPeakInstanceHours = fixedPeakInstances * hourlyTraffic.length;
  const idleInstanceHoursSaved = Math.max(
    0,
    fixedPeakInstanceHours - elasticInstanceHours
  );
  const overProvisioningWastePct =
    fixedPeakInstanceHours > 0
      ? round2((idleInstanceHoursSaved / fixedPeakInstanceHours) * 100)
      : 0;

  const dailyElasticCost = round2(elasticInstanceHours * hourlyRate);
  const dailyFixedPeakCost = round2(fixedPeakInstanceHours * hourlyRate);
  const monthlyElasticCost = round2(dailyElasticCost * daysPerMonth);
  const monthlyFixedPeakCost = round2(dailyFixedPeakCost * daysPerMonth);
  const monthlySavings = round2(monthlyFixedPeakCost - monthlyElasticCost);
  const savingsPct =
    monthlyFixedPeakCost > 0
      ? round2((monthlySavings / monthlyFixedPeakCost) * 100)
      : 0;

  const avgCpuUtilizationPct = round2(
    hourly.reduce((sum, h) => sum + h.cpuUtilizationPct, 0) / hourly.length
  );

  return {
    label,
    instanceCapacity,
    effectiveCapacityPerInstance: round2(effectiveCapacityPerInstance),
    hourlyRate,
    parameters: {
      targetUtilisationPct: Math.round(targetUtilisation * 100),
      minInstances,
      scaleUpDelayHours,
    },
    summary: {
      peakRps: round2(peakRps),
      avgRps: round2(avgRps),
      peakToAvgRatio: avgRps > 0 ? round2(peakRps / avgRps) : 1,
      fixedPeakInstances,
      minActiveInstances: Math.min(...hourly.map((h) => h.servingInstances)),
      maxActiveInstances: Math.max(...hourly.map((h) => h.servingInstances)),
      elasticInstanceHours,
      neededInstanceHours,
      fixedPeakInstanceHours,
      overProvisioningWastePct,
      dailyElasticCost,
      dailyFixedPeakCost,
      monthlyElasticCost,
      monthlyFixedPeakCost,
      monthlySavings,
      savingsPct,
      avgCpuUtilizationPct,
      slaBreachCount: slaBreachHours.length,
      scaleUpCount: scalingEvents.filter((e) => e.type === "scale_up").length,
      scaleDownCount: scalingEvents.filter((e) => e.type === "scale_down")
        .length,
    },
    hourly,
    scalingEvents,
    slaBreachHours,
  };
}

export function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}
