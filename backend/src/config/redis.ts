import { Redis } from "ioredis";

const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL)
  : new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: Number(process.env.REDIS_PORT) || 6379,
    });
    
export const redisPublisher = redis.duplicate();
export const redisSubscriber = redis.duplicate();

redisPublisher.on("error", (error) => {
  console.error(`Valkey publisher errro: ${error}`);
});

redisSubscriber.on("error", (error) => {
  console.error(`Valkey subscriber errro: ${error}`);
});

redis.on("connect", () => {
  console.log("connected to valkey");
});

redis.on("error", (erorr) => {
  console.error("valkey connection erorr:", erorr);
});

export default redis;
