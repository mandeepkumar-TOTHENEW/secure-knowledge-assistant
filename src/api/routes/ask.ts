import { Router } from "express";
import { z } from "zod";
import { askQuestion } from "../../agent/graph.js";
import type { AuthedRequest } from "../middleware/auth.js";

const bodySchema = z.object({
  question: z.string().min(1).max(4000),
});

export const askRouter = Router();

askRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    if (!req.team) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Invalid request body" });
      return;
    }
    const result = await askQuestion(req.team, parsed.data.question);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});
