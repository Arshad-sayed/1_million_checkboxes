import type { Request, Response, NextFunction } from "express";
import redis from "../config/redis.js";

export const authenticateSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { sessionId } = req.cookies;

  if (!sessionId || typeof sessionId !== "string") {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const userId = await redis.get(`session:${sessionId}`);

  if (userId === null) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  res.locals.userId = userId;
  next();
};
