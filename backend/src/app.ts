import express from "express";
import cors from "cors";
import "dotenv/config";

import checkboxRouter from "./routes/checkbox.routes.js";

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

app.get("/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: " server is healthy and up and running",
  });
});

app.use()

export default app;
