import "dotenv/config";
import express from "express";
import cors from "cors";
import { ensureSchema, isDatabaseConfigured } from "./config/db.js";
import { HACKATHON_META } from "./config/cloudConfig.js";
import healthRoutes from "./routes/healthRoutes.js";
import configRoutes from "./routes/configRoutes.js";
import estimateRoutes from "./routes/estimateRoutes.js";
import scenarioRoutes from "./routes/scenarioRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  const rawOrigins = process.env.CORS_ORIGIN || "http://localhost:5173";
  const allowedOrigins = rawOrigins
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server, curl, health checks without Origin header
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const err = new Error(`Origin ${origin} not allowed by CORS policy`);
        err.statusCode = 403;
        return callback(err);
      },
      methods: ["GET", "POST", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  app.use(express.json({ limit: "1mb" }));

  app.get("/", (_req, res) => {
    res.json({
      name: HACKATHON_META.appName,
      problem: HACKATHON_META.problem,
      roll_no: HACKATHON_META.rollNo,
      endpoints: [
        "GET /health",
        "GET /api/config",
        "POST /api/estimate",
        "GET /api/scenarios",
        "GET /api/scenarios/:id",
        "POST /api/scenarios",
        "DELETE /api/scenarios/:id",
      ],
    });
  });

  app.use("/health", healthRoutes);
  app.use("/api/config", configRoutes);
  app.use("/api/estimate", estimateRoutes);
  app.use("/api/scenarios", scenarioRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const PORT = Number(process.env.PORT || 5000);
const isDirectRun =
  process.argv[1] && process.argv[1].endsWith("server.js");

if (isDirectRun) {
  const app = createApp();
  app.listen(PORT, async () => {
    console.log(
      `[CloudWise API] Listening on port ${PORT} (roll_no=${HACKATHON_META.rollNo}, problem=${HACKATHON_META.problem})`
    );
    if (isDatabaseConfigured()) {
      try {
        await ensureSchema();
        console.log("[DB] Cloud Postgres connected and schema ready.");
      } catch (err) {
        console.warn("[DB] Startup connection warning:", err.message);
      }
    } else {
      console.warn(
        "[DB] DATABASE_URL not set. Saved scenarios endpoints will return 503 until configured."
      );
    }
  });
}
