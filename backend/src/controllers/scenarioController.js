import crypto from "crypto";
import { query } from "../config/db.js";
import { buildEstimateResponse } from "./estimateController.js";

function generateScenarioId() {
  return crypto.randomBytes(4).toString("hex");
}

export async function listScenarios(_req, res, next) {
  try {
    const result = await query(
      `SELECT id, name, description, workload, result, created_at
       FROM scenarios
       ORDER BY created_at DESC
       LIMIT 100`
    );

    const scenarios = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      workload: row.workload,
      summary: {
        serviceModel: row.result?.recommendation?.serviceModel?.recommended,
        deploymentModel:
          row.result?.recommendation?.deploymentModel?.recommended,
        cheapestOptionName: row.result?.costs?.cheapestOptionName,
        cheapestOptionTotal: row.result?.costs?.cheapestOptionTotal,
        peakRps: row.result?.recommendation?.trafficMetrics?.peakRps,
        users: row.workload?.users,
        overProvisioningWastePct:
          row.result?.simulation?.summary?.overProvisioningWastePct,
        monthlySavings: row.result?.simulation?.summary?.monthlySavings,
        slaBreachCount: row.result?.simulation?.summary?.slaBreachCount,
      },
    }));

    res.json({ scenarios });
  } catch (err) {
    next(err);
  }
}

export async function getScenarioById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT id, name, description, workload, result, created_at
       FROM scenarios
       WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Scenario not found",
        id,
      });
    }

    const row = result.rows[0];
    res.json({
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      workload: row.workload,
      result: row.result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createScenario(req, res, next) {
  try {
    const { name, description, workload } = req.validatedBody;
    const computed = buildEstimateResponse(workload);
    const id = generateScenarioId();

    const insertResult = await query(
      `INSERT INTO scenarios (id, name, description, workload, result)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
       RETURNING id, name, description, workload, result, created_at`,
      [id, name, description, JSON.stringify(workload), JSON.stringify(computed)]
    );

    const row = insertResult.rows[0];
    res.status(201).json({
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: row.created_at,
      workload: row.workload,
      result: row.result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteScenario(req, res, next) {
  try {
    const { id } = req.params;
    const result = await query(
      `DELETE FROM scenarios WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Scenario not found",
        id,
      });
    }

    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
}
