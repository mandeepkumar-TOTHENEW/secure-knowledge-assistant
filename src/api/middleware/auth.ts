import type { NextFunction, Request, Response } from "express";
import {
  resolveTeamFromBearer,
  UnauthorizedError,
} from "../../auth/resolveTeam.js";
import type { Team } from "../../config/index.js";
import { auditLog } from "../../logging/audit.js";

export type AuthedRequest = Request & { team?: Team };

export function authMiddleware(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  try {
    req.team = resolveTeamFromBearer(req.headers.authorization);
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      auditLog({ tool: "auth", query: "", outcome: "unauthorized" });
      res.status(401).json({ success: false, message: err.message });
      return;
    }
    next(err);
  }
}
