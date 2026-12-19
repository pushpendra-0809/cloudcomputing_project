import { DECISION_RULES, MODEL_PROFILES } from "../config/decisionRules.js";

/**
 * Transparent, rule-based Cloud Service & Deployment Model Recommendation Engine.
 * Every rule referenced here matches DECISION_RULES shown on the "How We Decide" page.
 */
export function recommendCloudModels(workload) {
  const {
    applicationType = "web-app-api",
    users = 100,
    hourlyTraffic = [],
    osLevelControl = false,
    dataOnCampus = false,
    technicalExpertise = "medium",
    infrastructureRequirements = "managed-platform",
    budgetLevel = "medium",
    securityLevel = "standard",
    communityShared = false,
  } = workload;

  const peakTraffic = hourlyTraffic.length ? Math.max(...hourlyTraffic) : 0;
  const avgTraffic = hourlyTraffic.length
    ? hourlyTraffic.reduce((a, b) => a + b, 0) / hourlyTraffic.length
    : 0;
  const peakToAvgRatio =
    avgTraffic > 0 ? Math.round((peakTraffic / avgTraffic) * 100) / 100 : 1;

  // --- 1. SERVICE MODEL DECISION ---
  let serviceModel = "PaaS";
  let serviceRuleId = "SM-06";
  const serviceReasons = [];
  let alternativeService = "IaaS";

  if (osLevelControl || infrastructureRequirements === "full-control") {
    serviceModel = "IaaS";
    serviceRuleId = "SM-01";
    alternativeService = "PaaS";
    if (osLevelControl) {
      serviceReasons.push(
        "You requested OS-level control, which is only available with IaaS virtual machines."
      );
    }
    if (infrastructureRequirements === "full-control") {
      serviceReasons.push(
        "Your infrastructure requirement asks for full control over networking, OS, and runtimes."
      );
    }
  } else if (
    applicationType === "off-the-shelf-business" ||
    (technicalExpertise === "low" && infrastructureRequirements === "minimal")
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SM-02";
    alternativeService = "PaaS";
    if (applicationType === "off-the-shelf-business") {
      serviceReasons.push(
        "Standard business applications map best to ready-to-use SaaS subscriptions."
      );
    }
    if (technicalExpertise === "low") {
      serviceReasons.push(
        "Low technical expertise favors managed software without server or runtime operations."
      );
    }
  } else if (
    budgetLevel === "low" &&
    users <= 100 &&
    applicationType !== "data-ml-pipeline"
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SM-03";
    alternativeService = "PaaS";
    serviceReasons.push(
      `With ${users} users and a low budget, predictable per-user SaaS pricing avoids idle VM costs.`
    );
  } else if (
    ["web-app-api", "erp-campus", "realtime-ecommerce"].includes(
      applicationType
    ) ||
    infrastructureRequirements === "managed-platform"
  ) {
    serviceModel = "PaaS";
    serviceRuleId = "SM-04";
    alternativeService = peakTraffic >= 350 ? "IaaS" : "SaaS";
    serviceReasons.push(
      `Your workload type (${formatAppType(
        applicationType
      )}) benefits from managed platform scaling without OS patching.`
    );
    if (peakToAvgRatio >= 2.0) {
      serviceReasons.push(
        `Your traffic peaks at ${peakToAvgRatio}× the daily average — PaaS scales one instance at a time automatically.`
      );
    }
  } else if (
    technicalExpertise === "high" &&
    ["custom-infrastructure", "data-ml-pipeline"].includes(applicationType)
  ) {
    serviceModel = "IaaS";
    serviceRuleId = "SM-05";
    alternativeService = "PaaS";
    serviceReasons.push(
      `High technical expertise combined with ${formatAppType(
        applicationType
      )} lets your team optimize VM sizing and reserved capacity on IaaS.`
    );
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "SM-06";
    alternativeService = "IaaS";
    serviceReasons.push(
      "PaaS offers the best balance of developer velocity, auto-scaling, and predictable operations."
    );
  }

  // --- 2. DEPLOYMENT MODEL DECISION ---
  let deploymentModel = "Public";
  let deploymentRuleId = "DM-06";
  const deploymentReasons = [];
  let alternativeDeployment = "Hybrid";

  if (communityShared) {
    deploymentModel = "Community";
    deploymentRuleId = "DM-01";
    alternativeDeployment = "Hybrid";
    deploymentReasons.push(
      "Workload is shared across partner institutions/organizations, making a Community Cloud ideal for shared cost and governance."
    );
  } else if (dataOnCampus && peakToAvgRatio >= 2.5) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DM-02";
    alternativeDeployment = "Private";
    deploymentReasons.push(
      "Data must stay on campus, while traffic spikes strongly (peak-to-average ratio " +
        `${peakToAvgRatio}× ≥ 2.5×).`
    );
    deploymentReasons.push(
      "Hybrid keeps sensitive records on campus and bursts stateless peak traffic to the public cloud."
    );
  } else if (dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "DM-03";
    alternativeDeployment = "Hybrid";
    deploymentReasons.push(
      "Data must stay on campus and traffic is relatively steady " +
        `(peak-to-average ratio ${peakToAvgRatio}× < 2.5×).`
    );
    deploymentReasons.push(
      "Private campus/single-tenant hosting ensures strict residency and full governance."
    );
  } else if (securityLevel === "strict-compliance") {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DM-04";
    alternativeDeployment = "Private";
    deploymentReasons.push(
      "Strict compliance requirements benefit from isolating sensitive data privately while serving web users from scalable cloud tiers."
    );
  } else if (securityLevel === "high" && osLevelControl) {
    deploymentModel = "Private";
    deploymentRuleId = "DM-05";
    alternativeDeployment = "Hybrid";
    deploymentReasons.push(
      "High security requirements combined with OS-level control favor single-tenant Private Cloud isolation."
    );
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DM-06";
    alternativeDeployment = securityLevel === "high" ? "Hybrid" : "Community";
    deploymentReasons.push(
      "No campus data residency mandate was set; Public Cloud delivers zero upfront hardware cost and elastic scaling."
    );
  }

  const triggeredRules = DECISION_RULES.filter(
    (r) => r.id === serviceRuleId || r.id === deploymentRuleId
  );

  return {
    serviceModel: {
      recommended: serviceModel,
      alternative: alternativeService,
      ruleId: serviceRuleId,
      reasons: serviceReasons,
      advantages: MODEL_PROFILES[serviceModel].advantages,
      limitations: MODEL_PROFILES[serviceModel].limitations,
      alternativeSummary: MODEL_PROFILES[alternativeService].advantages[0],
    },
    deploymentModel: {
      recommended: deploymentModel,
      alternative: alternativeDeployment,
      ruleId: deploymentRuleId,
      reasons: deploymentReasons,
      advantages: MODEL_PROFILES[deploymentModel].advantages,
      limitations: MODEL_PROFILES[deploymentModel].limitations,
      alternativeSummary: MODEL_PROFILES[alternativeDeployment].advantages[0],
    },
    trafficMetrics: {
      peakRps: peakTraffic,
      avgRps: Math.round(avgTraffic * 100) / 100,
      peakToAvgRatio,
    },
    triggeredRules,
  };
}

function formatAppType(type) {
  const labels = {
    "off-the-shelf-business": "Off-the-shelf Business Software",
    "web-app-api": "Web App / REST API",
    "custom-infrastructure": "Custom Infrastructure / Legacy App",
    "erp-campus": "College ERP / Portal",
    "data-ml-pipeline": "Data / ML Compute Pipeline",
    "realtime-ecommerce": "Real-time / E-commerce / Food Delivery",
  };
  return labels[type] || type;
}
