export function formatINR(value, maximumFractionDigits = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(num);
}

export function formatNumber(value, maximumFractionDigits = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(num);
}

export function formatDate(isoString) {
  if (!isoString) return "—";
  try {
    return new Date(isoString).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

export const APPLICATION_TYPE_OPTIONS = [
  { value: "erp-campus", label: "College ERP / Portal" },
  { value: "realtime-ecommerce", label: "Real-time / E-commerce / Food Delivery" },
  { value: "web-app-api", label: "Web Application / REST API" },
  { value: "off-the-shelf-business", label: "Off-the-shelf Business Tool" },
  { value: "data-ml-pipeline", label: "Data / ML Compute Pipeline" },
  { value: "custom-infrastructure", label: "Custom Infrastructure / Legacy App" },
];

export const EXPERTISE_OPTIONS = [
  { value: "low", label: "Low (prefer minimal ops)" },
  { value: "medium", label: "Medium (standard dev team)" },
  { value: "high", label: "High (dedicated DevOps/SRE)" },
];

export const INFRASTRUCTURE_OPTIONS = [
  { value: "minimal", label: "Minimal (turnkey software)" },
  { value: "managed-platform", label: "Managed Platform (auto-scaling runtime)" },
  { value: "full-control", label: "Full Control (custom OS & networking)" },
];

export const BUDGET_OPTIONS = [
  { value: "low", label: "Low (cost-sensitive startup)" },
  { value: "medium", label: "Medium (balanced)" },
  { value: "high", label: "High (performance / control priority)" },
];

export const SECURITY_OPTIONS = [
  { value: "standard", label: "Standard (public web security)" },
  { value: "high", label: "High (isolated / sensitive data)" },
  { value: "strict-compliance", label: "Strict Compliance (regulated workload)" },
];
