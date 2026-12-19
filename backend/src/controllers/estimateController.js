import { SYSTEM_PARAMETERS, RATE_CARD } from "../config/cloudConfig.js";
import { recommendCloudModels } from "../services/recommendationService.js";
import { calculateMonthlyCosts } from "../services/costCalculatorService.js";
import { runScalingSimulation } from "../services/scalingSimulatorService.js";

export function buildEstimateResponse(workload) {
  const recommendation = recommendCloudModels(workload);
  const costs = calculateMonthlyCosts(workload);

  // Primary simulation aligns with the recommended service model (PaaS vs IaaS)
  const vm = RATE_CARD.iaas[workload.vmSize] || RATE_CARD.iaas.medium;
  const simulationTarget =
    workload.vmSize && recommendation.serviceModel.recommended === "IaaS"
      ? {
          instanceCapacity: vm.capacityRps,
          hourlyRate: vm.hourlyRate,
          label: vm.name,
        }
      : {
          instanceCapacity: RATE_CARD.paas.capacityRps,
          hourlyRate: RATE_CARD.paas.hourlyRate,
          label: RATE_CARD.paas.name,
        };

  const simulation = runScalingSimulation({
    hourlyTraffic: workload.hourlyTraffic,
    ...simulationTarget,
  });

  return {
    generatedAt: new Date().toISOString(),
    systemParameters: SYSTEM_PARAMETERS,
    workload,
    recommendation,
    costs,
    simulation,
  };
}

export function postEstimate(req, res) {
  const estimate = buildEstimateResponse(req.validatedBody);
  res.json(estimate);
}
