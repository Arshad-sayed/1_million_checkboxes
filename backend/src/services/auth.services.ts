import { randomBytes } from "node:crypto";
import redis from "../config/redis.js";

export const createSession = async (userId: string) => {
  const sessionId = randomBytes(32).toString("hex");

  const key = `session:${sessionId}`;
  const seconds = 86400;

  await redis.set(key, userId, "EX", seconds);

  return sessionId;
};
