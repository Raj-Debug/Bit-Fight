import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { getProblemOfTheDay, runPotd, submitPotd } from "../services/potd.service.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const potd = await getProblemOfTheDay();
    if (!potd) {
      return res.status(404).json({ message: "No problems available" });
    }
    res.json(potd);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to load Problem of the Day" });
  }
});

router.post("/run", authMiddleware, async (req, res) => {
  try {
    const { problemId, language, sourceCode } = req.body || {};
    if (!problemId || !language || typeof sourceCode !== "string") {
      return res.status(400).json({ message: "problemId, language, and sourceCode are required" });
    }
    const result = await runPotd({ problemId, language, sourceCode });
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message || "Failed to run code" });
  }
});

router.post("/submit", authMiddleware, async (req, res) => {
  try {
    const { problemId, language, sourceCode } = req.body || {};
    if (!problemId || !language || typeof sourceCode !== "string") {
      return res.status(400).json({ message: "problemId, language, and sourceCode are required" });
    }
    const result = await submitPotd({ problemId, language, sourceCode });
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message || "Failed to submit code" });
  }
});

export default router;
