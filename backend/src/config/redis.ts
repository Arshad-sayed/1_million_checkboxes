import { Redis } from "ioredis";

const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
});

redis.on("connect", () => {
  console.log("connected to valkey");
});

redis.on("error",(erorr)=> {
    console.error("valkey connection erorr:",erorr);
    
})

export default redis;
