
import { Redis } from "@upstash/redis";

const DAILY_LIMIT_MICRO_USD = 5_000_000;

// Reserve $0.05 for each extraction request.
// This is deliberately conservative, not a claim about exact usage.
const RESERVATION_MICRO_USD = 50_000;



const RESERVE_SCRIPT = `
local current = tonumber(redis.call("GET", KEYS[1]) or "0")
local amount = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])

if current + amount > limit then
  return {0, current}
end

local updated = redis.call("INCRBY", KEYS[1], amount)

if updated == amount then
  redis.call("EXPIRE", KEYS[1], ttl)
end

return {1, updated}
`;

export async function reserveDailyBudget() {
    const now = new Date();

    // One separate budget key per UTC calendar day.
    const date = now.toISOString().slice(0, 10);
    const key = `meterline:gemini:budget:${date}`;

    // Expire the key at the next UTC midnight.
    const nextMidnight = new Date(
        Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate() + 1
        )
    );

    const ttlSeconds = Math.max(
        60,
        Math.ceil((nextMidnight.getTime() - now.getTime()) / 1000)
    );
    const redis = new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL!,
        token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });

    const result = (await redis.eval(
        RESERVE_SCRIPT,
        [key],
        [
            RESERVATION_MICRO_USD,
            DAILY_LIMIT_MICRO_USD,
            ttlSeconds,
        ]
    )) as [number, number];

    const allowed = Number(result[0]) === 1;
    const reserved = Number(result[1]);

    return {
        allowed,
        reservedMicroUsd: reserved,
        limitMicroUsd: DAILY_LIMIT_MICRO_USD,
        reservationPerRequestMicroUsd: RESERVATION_MICRO_USD,
    };
}