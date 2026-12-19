import {
  HACKATHON_META,
  RATE_CARD,
  SYSTEM_PARAMETERS,
  WORKLOAD_TEMPLATES,
} from "../config/cloudConfig.js";
import { DECISION_RULES, MODEL_PROFILES } from "../config/decisionRules.js";

export function getConfig(_req, res) {
  res.json({
    meta: HACKATHON_META,
    systemParameters: SYSTEM_PARAMETERS,
    rateCard: RATE_CARD,
    templates: WORKLOAD_TEMPLATES,
    decisionRules: DECISION_RULES,
    modelProfiles: MODEL_PROFILES,
  });
}
