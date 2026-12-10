import express from "express";
import cors from "cors";
import "dotenv/config";
import cookieParser from "cookie-parser";

import checkboxRouter from "./routes/checkbox.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import authRouter from "./routes/auth.routes.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use("/api/checkboxes", checkboxRouter);
app.use("/auth", authRouter);

app.get("/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: " server is healthy and up and running",
  });
});

app.use(errorMiddleware);

export default app;
