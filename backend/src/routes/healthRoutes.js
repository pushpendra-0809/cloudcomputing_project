import { Router } from "express";
import { execSync } from "child_process";
import { HACKATHON_META } from "../config/cloudConfig.js";
import { getDatabaseStatus } from "../config/db.js";

const router = Router();

function resolveCommitSha() {
  const envCommit =
    process.env.RENDER_GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    "";
  if (envCommit.trim()) {
    return envCommit.trim().slice(0, 7);
  }
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "local-dev";
  }
}

const COMMIT_SHA = resolveCommitSha();

router.get("/", (_req, res) => {
  res.json({
    status: "ok",
    roll_no: HACKATHON_META.rollNo,
    problem: HACKATHON_META.problem,
    commit: COMMIT_SHA,
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
