import { z } from "zod";

const hourlyTrafficSchema = z
  .array(
    z
      .number({ invalid_type_error: "Each hourly traffic value must be a number." })
      .finite("Hourly traffic must be a finite number.")
      .min(0, "Hourly traffic cannot be negative.")
      .max(1000000, "Hourly traffic exceeds realistic limit (1,000,000 req/s).")
  )
  .length(24, "hourlyTraffic must contain exactly 24 hourly values (00:00 to 23:00).");

export const workloadSchema = z.object({
  users: z
    .number({ invalid_type_error: "Users must be a number." })
    .int("Users must be a whole number.")
    .min(1, "Users must be at least 1.")
    .max(10000000, "Users exceeds maximum allowed value."),
  hourlyTraffic: hourlyTrafficSchema,
  storageGb: z
    .number({ invalid_type_error: "Storage GB must be a number." })
    .finite()
    .min(0, "Storage GB cannot be negative.")
    .max(10000000, "Storage GB exceeds limit."),
  dataOutGb: z
    .number({ invalid_type_error: "Data-out GB must be a number." })
    .finite()
    .min(0, "Data-out GB cannot be negative.")
    .max(10000000, "Data-out GB exceeds limit."),
  osLevelControl: z.boolean().default(false),
  dataOnCampus: z.boolean().default(false),
  vmSize: z.enum(["small", "medium", "large"]).default("medium"),
  applicationType: z
    .enum([
      "off-the-shelf-business",
      "web-app-api",
      "custom-infrastructure",
      "erp-campus",
      "data-ml-pipeline",
      "realtime-ecommerce",
    ])
    .default("web-app-api"),
  technicalExpertise: z.enum(["low", "medium", "high"]).default("medium"),
  infrastructureRequirements: z
    .enum(["minimal", "managed-platform", "full-control"])
    .default("managed-platform"),
  budgetLevel: z.enum(["low", "medium", "high"]).default("medium"),
  securityLevel: z
    .enum(["standard", "high", "strict-compliance"])
    .default("standard"),
  communityShared: z.boolean().default(false),
});

export const saveScenarioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Scenario name must be at least 2 characters.")
    .max(80, "Scenario name must be 80 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or fewer.")
    .optional()
    .default(""),
  workload: workloadSchema,
});

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return res.status(400).json({
        error: "Validation failed",
        details,
      });
    }
    req.validatedBody = parsed.data;
    next();
  };
}
