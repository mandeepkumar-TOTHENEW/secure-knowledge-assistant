import express from "express";
import helmet from "helmet";
import { assertRuntimeConfig, appConfig } from "./config/index.js";
import { askRouter } from "./api/routes/ask.js";
import { authMiddleware } from "./api/middleware/auth.js";
import { handleMcpRequest } from "./mcp/transport.js";
import { logger } from "./logging/audit.js";
import { mountSwagger } from "./swagger/setup.js";

assertRuntimeConfig();

const app = express();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

mountSwagger(app);

app.get("/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

app.use("/ask", authMiddleware, askRouter);
app.get("/mcp", authMiddleware, handleMcpRequest);
app.post("/mcp", authMiddleware, handleMcpRequest);

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    logger.error({ err }, "unhandled error");
    res.status(500).json({ success: false, message: "Internal server error" });
  },
);

app.listen(appConfig.port, () => {
  logger.info(`Knowledge API listening on port ${appConfig.port}`);
});
