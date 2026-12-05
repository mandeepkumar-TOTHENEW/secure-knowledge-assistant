import type { NextFunction, Request, Response } from "express";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import type { AuthedRequest } from "../api/middleware/auth.js";
import { createMcpServer } from "./server.js";

export async function handleMcpRequest(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.team) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const mcpHandler = createMcpHandler(() => createMcpServer(req.team!), {
      legacy: "stateless",
    });
    const nodeMcpHandler = toNodeHandler(mcpHandler);
    await nodeMcpHandler(req, res, req.body);
  } catch (error) {
    next(error);
  }
}
