import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.use((req, res, next) => {
    const startedAt = process.hrtime.bigint();
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      logger.info(
        {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        },
        "HTTP request completed",
      );
    });
    next();
  });

  app.get("/api/health/live", (_req, res) =>
    res.status(200).json({ status: "ok", service: "revpilot-api" }),
  );
  app.get("/api/health/ready", (_req, res) =>
    res.status(200).json({ status: "ready", database: "not_checked_in_foundation" }),
  );
  app.use((_req, res) =>
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } }),
  );

  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    logger.error({ err: error }, "Unhandled request error");
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
    });
  };
  app.use(errors);
  return app;
}
