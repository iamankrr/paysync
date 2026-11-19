import express, { Request, Response } from "express";
import { env } from "./config/env";
import { prisma } from "./config/prisma";

const app = express();

// Request body (JSON) ko padhne ke liye
app.use(express.json());

// Health check route: server zinda hai ya nahi
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "PaySync API is running",
    data: {
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// Database health check: PostgreSQL se connection hai ya nahi
app.get("/api/health/db", async (_req: Request, res: Response) => {
  try {
    const rows = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    res.status(200).json({
      success: true,
      message: "Database connected",
      data: { database: rows[0].db },
    });
  } catch (error) {
    console.error("Database health check failed:", error);
    res.status(503).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

export default app;