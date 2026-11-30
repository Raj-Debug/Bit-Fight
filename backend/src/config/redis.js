import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true });

redis.on("connect", () => {
  console.log("Redis connected");
});

redis.on("error", (error) => {
  console.error(`Redis error: ${error.message}`);
});

export async function connectRedis() {
  await redis.connect();
}

export default redis;
