import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import redis from "../config/redis.js";

export const checkBoxRateLimit = rateLimit({
  windowMs: 5 * 1000,
  limit: 1,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req, res) => res.locals.userId,
  store: new RedisStore({
    sendCommand: (...args: string[]) =>
      redis.call(args[0], ...args.slice(1)) as Promise<any>,
  }),
  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: "Please wait for 5 seconds before changing another checkbox",
    });
  },
});
