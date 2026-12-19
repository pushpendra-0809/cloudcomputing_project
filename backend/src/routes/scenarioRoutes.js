import { Router } from "express";
import {
  createScenario,
  deleteScenario,
  getScenarioById,
  listScenarios,
} from "../controllers/scenarioController.js";
import {
  saveScenarioSchema,
  validateBody,
} from "../middleware/validateWorkload.js";

const router = Router();

router.get("/", listScenarios);
router.get("/:id", getScenarioById);
router.post("/", validateBody(saveScenarioSchema), createScenario);
router.delete("/:id", deleteScenario);

export default router;
