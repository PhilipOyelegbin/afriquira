import { Router } from "express";
import agentController from "../controllers/agent.controller.js";
import downloadController from "../controllers/download.controller.js";

const router = Router();

router.get("/", (req, res) => {
  return res.render("index");
});

router.get("/health", (req, res) => {
  return res.json({ status: "ok", uptime: process.uptime() });
});

router.post("/agent", agentController);

router.get("/outputs/:filename", downloadController);

export default router;
