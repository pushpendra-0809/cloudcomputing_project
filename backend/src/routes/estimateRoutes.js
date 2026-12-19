import { Router } from "express";
import { postEstimate } from "../controllers/estimateController.js";
import {
  validateBody,
  workloadSchema,
} from "../middleware/validateWorkload.js";

const router = Router();

router.post("/", validateBody(workloadSchema), postEstimate);

export default router;
