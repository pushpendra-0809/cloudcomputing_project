/**
 * Transparent Rule Catalogue for CloudWise Recommendation Engine.
 * Exposed via GET /api/config so the "How We Decide" page always matches
 * the exact logic executed by POST /api/estimate.
 */

export const DECISION_RULES = [
  // Service Model Rules (IaaS / PaaS / SaaS)
  {
    id: "SM-01",
    category: "service_model",
    priority: 1,
    title: "OS-level control requires IaaS",
    condition: "osLevelControl === true OR infrastructureRequirements === 'full-control'",
    outcome: "IaaS",
    explanation:
      "Only Infrastructure as a Service exposes the guest OS, kernel parameters, custom networking, and root access.",
  },
  {
    id: "SM-02",
    category: "service_model",
    priority: 2,
    title: "Low ops expertise + standard business app favors SaaS",
    condition:
      "applicationType === 'off-the-shelf-business' OR (technicalExpertise === 'low' AND infrastructureRequirements === 'minimal' AND !osLevelControl)",
    outcome: "SaaS",
    explanation:
      "When the workload matches ready-made software and the team has limited cloud ops bandwidth, SaaS removes deployment and maintenance overhead.",
  },
  {
    id: "SM-03",
    category: "service_model",
    priority: 3,
    title: "Small user base + strict low budget favors SaaS when no custom runtime is needed",
    condition: "budgetLevel === 'low' AND users <= 100 AND !osLevelControl AND applicationType !== 'data-ml-pipeline'",
    outcome: "SaaS",
    explanation:
      "Predictable per-user subscription pricing avoids paying for idle virtual servers or dedicated DevOps effort.",
  },
  {
    id: "SM-04",
    category: "service_model",
    priority: 4,
    title: "Custom web/API, ERP, or spiky e-commerce apps favor PaaS",
    condition:
      "!osLevelControl AND (applicationType in ['web-app-api', 'erp-campus', 'realtime-ecommerce'] OR infrastructureRequirements === 'managed-platform')",
    outcome: "PaaS",
    explanation:
      "Platform as a Service handles patching, runtime scaling, and load balancing automatically so developers focus on application code.",
  },
  {
    id: "SM-05",
    category: "service_model",
    priority: 5,
    title: "High technical expertise + compute-heavy pipelines favor IaaS",
    condition: "technicalExpertise === 'high' AND applicationType in ['custom-infrastructure', 'data-ml-pipeline']",
    outcome: "IaaS",
    explanation:
      "Experienced teams running heavy compute pipelines benefit from right-sizing VM families and combining reserved + on-demand capacity.",
  },
  {
    id: "SM-06",
    category: "service_model",
    priority: 6,
    title: "Default balanced recommendation",
    condition: "No stronger rule triggered",
    outcome: "PaaS",
    explanation:
      "PaaS provides the safest balance between developer productivity, automatic scaling, and cost efficiency for typical startups.",
  },

  // Deployment Model Rules (Public / Private / Hybrid / Community)
  {
    id: "DM-01",
    category: "deployment_model",
    priority: 1,
    title: "Inter-institution / shared consortium workload uses Community Cloud",
    condition: "communityShared === true",
    outcome: "Community",
    explanation:
      "When multiple colleges or partner organizations share governance, compliance, and infrastructure costs, a Community Cloud fits best.",
  },
  {
    id: "DM-02",
    category: "deployment_model",
    priority: 2,
    title: "On-campus data + spiky traffic (ratio ≥ 2.5×) uses Hybrid Cloud",
    condition: "dataOnCampus === true AND (peakTraffic / max(avgTraffic, 1)) >= 2.5",
    outcome: "Hybrid",
    explanation:
      "Sensitive records remain on campus (private infrastructure) while elastic traffic spikes burst safely to the public cloud.",
  },
  {
    id: "DM-03",
    category: "deployment_model",
    priority: 3,
    title: "On-campus data + steady traffic uses Private Cloud",
    condition: "dataOnCampus === true AND (peakTraffic / max(avgTraffic, 1)) < 2.5",
    outcome: "Private",
    explanation:
      "Keeping both data and steady workloads inside dedicated campus or single-tenant infrastructure satisfies residency and control policies.",
  },
  {
    id: "DM-04",
    category: "deployment_model",
    priority: 4,
    title: "Strict compliance without mandatory on-campus mandate uses Hybrid Cloud",
    condition: "dataOnCampus === false AND securityLevel === 'strict-compliance'",
    outcome: "Hybrid",
    explanation:
      "Regulated workloads isolate sensitive data planes privately while serving public web traffic from scalable cloud regions.",
  },
  {
    id: "DM-05",
    category: "deployment_model",
    priority: 5,
    title: "High security with high technical expertise uses Private Cloud",
    condition: "dataOnCampus === false AND securityLevel === 'high' AND osLevelControl === true",
    outcome: "Private",
    explanation:
      "Full OS control combined with high security requirements benefits from single-tenant isolation and custom network boundaries.",
  },
  {
    id: "DM-06",
    category: "deployment_model",
    priority: 6,
    title: "Standard cloud workload uses Public Cloud",
    condition: "dataOnCampus === false AND no stricter residency/compliance rule triggered",
    outcome: "Public",
    explanation:
      "Public cloud offers zero upfront hardware CapEx, rapid elasticity, and pay-as-you-go economics for startups.",
  },
];

export const MODEL_PROFILES = {
  IaaS: {
    advantages: [
      "Full OS, kernel, networking, and runtime control",
      "Supports custom binaries, legacy software, and specialized drivers",
      "Eligible for 40% Reserved IaaS savings and mixed base+burst plans",
    ],
    limitations: [
      "Team must manage OS patching, security hardening, and backups",
      "1-hour scale-up delay can cause SLA breaches on sudden traffic spikes",
      "Higher operational effort than PaaS or SaaS",
    ],
  },
  PaaS: {
    advantages: [
      "Zero OS maintenance; provider manages runtime and platform patching",
      "Scales one app instance at a time based on demand",
      "Faster deployment velocity for startups and student teams",
    ],
    limitations: [
      "No root/OS-level access or custom kernel modules",
      "Mild vendor/platform lock-in for managed services",
      "Per-instance rate (₹6/hr for 150 req/s) can exceed Large Reserved IaaS at high steady loads",
    ],
  },
  SaaS: {
    advantages: [
      "Fastest time-to-value with minimal infrastructure expertise",
      "Predictable per-user monthly billing (₹150/user/month)",
      "No capacity planning or scaling operations required",
    ],
    limitations: [
      "Least customization and no OS or runtime control",
      "Becomes expensive linearly as user count grows into the thousands",
      "Data residency and compliance depend on vendor options",
    ],
  },
  Public: {
    advantages: [
      "Zero upfront capital expenditure (pure pay-as-you-go)",
      "Highest elasticity for unpredictable or spiky demand",
      "Fast global onboarding with managed services",
    ],
    limitations: [
      "Shared physical multi-tenant hardware",
      "Data leaves campus premises (unsuitable for strict residency rules)",
      "Variable egress charges (₹5/GB data-out)",
    ],
  },
  Private: {
    advantages: [
      "Single-tenant isolation and full governance over data location",
      "Predictable latency for internal campus/enterprise users",
      "Meets strict data-must-stay-on-campus mandates",
    ],
    limitations: [
      "High upfront hardware cost (₹2,40,000 per server amortized over 36 months)",
      "Slow capacity expansion during unexpected traffic surges",
      "Requires dedicated power, cooling, and IT upkeep (₹3,000/month per server)",
    ],
  },
  Hybrid: {
    advantages: [
      "Keeps sensitive records on campus while bursting peaks to public cloud",
      "Balances compliance/residency with pay-as-you-go elasticity",
      "Avoids over-buying on-premise servers solely for rare peak hours",
    ],
    limitations: [
      "More complex networking, IAM, and security integration across environments",
      "Data synchronization between campus and cloud incurs transfer costs",
      "Requires careful monitoring of both private and public tiers",
    ],
  },
  Community: {
    advantages: [
      "Splits infrastructure costs across partner institutions (e.g., colleges)",
      "Shared governance and tailored academic/regulatory compliance",
      "Better isolation than general public cloud at lower cost than dedicated private",
    ],
    limitations: [
      "Requires coordination and SLAs between participating organizations",
      "Less elastic than hyper-scale public cloud",
      "Shared capacity planning can become contentious during synchronized exams/events",
    ],
  },
};
