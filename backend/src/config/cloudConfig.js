/**
 * CloudWise — Single Source of Truth Configuration
 * ABES Engineering College, Ghaziabad · Cloud Hackathon 2026 · Problem 2
 *
 * All system parameters and fictional ABES Cloud rate card values are taken
 * verbatim from Page 1 of the official Problem 2 PDF.
 * Keep everything here so values are easy to inspect and modify during the viva.
 */

export const HACKATHON_META = {
  rollNo: process.env.ROLL_NO || "2500320100881",
  problem: Number(process.env.PROBLEM_NUMBER || 2),
  appName: "CloudWise — Cloud Service Model and Cost Advisor",
};

export const SYSTEM_PARAMETERS = {
  targetUtilisation: 0.7, // 70% per instance
  minInstances: 1, // 1 instance at every hour
  scaleUpDelayHours: 1, // 1 hour: new instance serves traffic only from the next hour
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720, // 30 * 24
  currency: "INR",
  currencySymbol: "₹",
};

export const RATE_CARD = {
  iaas: {
    small: {
      id: "small",
      name: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      vcpu: 2,
      ramGb: 4,
      hourlyRate: 4, // ₹4 per hour
      capacityRps: 100, // 100 req/s
    },
    medium: {
      id: "medium",
      name: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      vcpu: 4,
      ramGb: 8,
      hourlyRate: 8, // ₹8 per hour
      capacityRps: 200, // 200 req/s
    },
    large: {
      id: "large",
      name: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      vcpu: 8,
      ramGb: 16,
      hourlyRate: 16, // ₹16 per hour
      capacityRps: 400, // 400 req/s
    },
  },
  reservedIaas: {
    discountFraction: 0.4, // 40% off on-demand rate
    billedHoursPerMonth: 720, // charged for all 720 hours of the month
  },
  paas: {
    name: "PaaS App Instance",
    hourlyRate: 6, // ₹6 per hour, scales one instance at a time
    capacityRps: 150, // 150 req/s
  },
  saas: {
    name: "SaaS Subscription",
    monthlyPerUser: 150, // ₹150 per user per month
    capacityRps: Infinity, // Unlimited
  },
  onPremise: {
    name: "On-Premise Server (= VM Large)",
    oneTimeCost: 240000, // ₹2,40,000 one-time per server
    amortizationMonths: 36, // spread over 36 months
    monthlyPowerAndUpkeep: 3000, // ₹3,000 per month per server
    capacityRps: 400, // 400 req/s (= VM Large)
  },
  storage: {
    monthlyPerGb: 2, // ₹2 per GB-month
  },
  dataTransferOut: {
    perGb: 5, // ₹5 per GB
  },
};

export const WORKLOAD_TEMPLATES = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Strong daytime campus hours (9 AM–5 PM) with light evening and overnight traffic.",
    hourlyTraffic: [
      15, 10, 8, 8, 12, 25, 60, 140, 290, 420, 460, 440,
      360, 430, 470, 410, 320, 210, 140, 95, 70, 50, 30, 20,
    ],
    defaults: {
      applicationType: "erp-campus",
      users: 1200,
      storageGb: 500,
      dataOutGb: 350,
      osLevelControl: false,
      dataOnCampus: true,
      technicalExpertise: "medium",
      infrastructureRequirements: "managed-platform",
      budgetLevel: "medium",
      securityLevel: "high",
      communityShared: false,
      vmSize: "medium",
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery App",
    description: "Sharp lunch (12–2 PM) and dinner (7–10 PM) spikes; ideal for testing elastic scaling.",
    hourlyTraffic: [
      40, 25, 15, 12, 15, 25, 55, 110, 160, 200, 260, 480,
      620, 540, 300, 220, 260, 380, 580, 720, 680, 490, 240, 110,
    ],
    defaults: {
      applicationType: "realtime-ecommerce",
      users: 2500,
      storageGb: 300,
      dataOutGb: 600,
      osLevelControl: false,
      dataOnCampus: false,
      technicalExpertise: "medium",
      infrastructureRequirements: "managed-platform",
      budgetLevel: "medium",
      securityLevel: "standard",
      communityShared: false,
      vmSize: "medium",
    },
  },
  {
    id: "steady-saas",
    name: "Startup Team Tool",
    description: "Steady low-to-moderate internal traffic for a small team with minimal ops staff.",
    hourlyTraffic: [
      10, 10, 10, 10, 10, 15, 25, 45, 75, 95, 105, 100,
      85, 100, 110, 95, 75, 50, 35, 25, 20, 15, 12, 10,
    ],
    defaults: {
      applicationType: "off-the-shelf-business",
      users: 60,
      storageGb: 100,
      dataOutGb: 80,
      osLevelControl: false,
      dataOnCampus: false,
      technicalExpertise: "low",
      infrastructureRequirements: "minimal",
      budgetLevel: "low",
      securityLevel: "standard",
      communityShared: false,
      vmSize: "small",
    },
  },
  {
    id: "ml-analytics",
    name: "Custom ML / Compute Platform",
    description: "High sustained compute requiring OS-level kernel/driver control and heavy data egress.",
    hourlyTraffic: [
      220, 210, 200, 200, 210, 240, 300, 380, 500, 580, 620, 640,
      600, 630, 650, 610, 560, 480, 400, 350, 310, 280, 250, 230,
    ],
    defaults: {
      applicationType: "data-ml-pipeline",
      users: 150,
      storageGb: 2000,
      dataOutGb: 1200,
      osLevelControl: true,
      dataOnCampus: false,
      technicalExpertise: "high",
      infrastructureRequirements: "full-control",
      budgetLevel: "high",
      securityLevel: "high",
      communityShared: false,
      vmSize: "large",
    },
  },
];
