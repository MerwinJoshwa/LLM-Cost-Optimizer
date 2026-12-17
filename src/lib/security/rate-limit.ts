import { Redis } from "@upstash/redis";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetSeconds: number;
  storeError?: boolean;
};

const RATE_LIMIT_SCRIPT = `
local current = tonumber(redis.call("INCR", KEYS[1]))
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], window)
end
local ttl = redis.call("TTL", KEYS[1])
if ttl < 0 then
  ttl = window
end
if current > limit then
  return {0, 0, ttl}
end
return {1, limit - current, ttl}
`;

// Fallback in-memory fixed window for non-budget routes when Redis is not configured
const memoryWindows = new Map<string, { count: number; expiresAt: number }>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export async function checkRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
  failClosed?: boolean;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds, failClosed = false } = options;
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    try {
      const redis = new Redis({ url: redisUrl, token: redisToken });
      const res = (await redis.eval(
        RATE_LIMIT_SCRIPT,
        [`meterline:rl:${key}`],
        [windowSeconds, limit]
      )) as [number, number, number];

      return {
        allowed: Number(res[0]) === 1,
        remaining: Math.max(0, Number(res[1])),
        limit,
        resetSeconds: Math.max(1, Number(res[2])),
      };
    } catch {
      if (failClosed) {
        return {
          allowed: false,
          remaining: 0,
          limit,
          resetSeconds: windowSeconds,
          storeError: true,
        };
      }
    }
  } else if (failClosed) {
    return {
      allowed: false,
      remaining: 0,
      limit,
      resetSeconds: windowSeconds,
      storeError: true,
    };
  }

  const now = Date.now();
  const existing = memoryWindows.get(key);
  if (!existing || existing.expiresAt <= now) {
    memoryWindows.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      limit,
      resetSeconds: windowSeconds,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - existing.count),
    limit,
    resetSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
  };
}
