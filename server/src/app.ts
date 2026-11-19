import express, { Request, Response } from "express";
import { env } from "./config/env";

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

export default app;