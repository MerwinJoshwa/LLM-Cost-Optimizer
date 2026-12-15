import { Redis } from "@upstash/redis";

export const DAILY_LIMIT_MICRO_USD = 5_000_000; // $5.00 / UTC day
export const RESERVATION_MICRO_USD = 50_000; // $0.05 conservative max reservation per extraction

export type RedisEvalClient = {
  eval: (
    script: string,
    keys: string[],
    args: Array<string | number>
  ) => Promise<unknown>;
};

export type BudgetReservationResult = {
  allowed: boolean;
  reservedMicroUsd: number;
  limitMicroUsd: number;
  reservationPerRequestMicroUsd: number;
  deduplicated: boolean;
  dateUtc: string;
};

const RESERVE_SCRIPT = `
local budgetKey = KEYS[1]
local idempKey = KEYS[2]
local amount = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])
local hasIdemp = ARGV[4]

if hasIdemp == "1" then
  local existing = redis.call("GET", idempKey)
  if existing then
    local current = tonumber(redis.call("GET", budgetKey) or "0")
    return {1, current, 1}
  end
end

local current = tonumber(redis.call("GET", budgetKey) or "0")
if current + amount > limit then
  return {0, current, 0}
end

local updated = redis.call("INCRBY", budgetKey, amount)
if updated == amount then
  redis.call("EXPIRE", budgetKey, ttl)
end

if hasIdemp == "1" then
  redis.call("SET", idempKey, "1", "EX", ttl)
end

return {1, updated, 0}
`;

const RECONCILE_SCRIPT = `
local budgetKey = KEYS[1]
local actualKey = KEYS[2]
local countKey = KEYS[3]
local reserved = tonumber(ARGV[1])
local actual = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])

local actualTotal = redis.call("INCRBY", actualKey, actual)
if actualTotal == actual then
  redis.call("EXPIRE", actualKey, ttl)
end

local reqCount = redis.call("INCRBY", countKey, 1)
if reqCount == 1 then
  redis.call("EXPIRE", countKey, ttl)
end

local diff = reserved - actual
if diff > 0 then
  local current = tonumber(redis.call("GET", budgetKey) or "0")
  local refund = math.min(current, diff)
  if refund > 0 then
    redis.call("DECRBY", budgetKey, refund)
  end
end

local finalReserved = tonumber(redis.call("GET", budgetKey) or "0")
return {finalReserved, actualTotal, reqCount}
`;

export function getUtcBudgetKeys(now = new Date(), idempotencyKey?: string) {
  const dateUtc = now.toISOString().slice(0, 10);
  const nextMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
  const ttlSeconds = Math.max(
    60,
    Math.ceil((nextMidnight.getTime() - now.getTime()) / 1000)
  );

  const sanitizedIdemp = idempotencyKey
    ? idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64)
    : "";

  return {
    dateUtc,
    ttlSeconds,
    budgetKey: `meterline:gemini:budget:${dateUtc}`,
    actualKey: `meterline:gemini:actual:${dateUtc}`,
    countKey: `meterline:gemini:count:${dateUtc}`,
    idempKey: sanitizedIdemp
      ? `meterline:gemini:idemp:${dateUtc}:${sanitizedIdemp}`
      : `meterline:gemini:idemp:${dateUtc}:none`,
    hasIdemp: sanitizedIdemp.length > 0 ? "1" : "0",
  };
}

function createDefaultRedisClient(): RedisEvalClient {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error("Upstash Redis configuration is missing.");
  }
  return new Redis({ url, token });
}

export async function reserveDailyBudget(options?: {
  client?: RedisEvalClient;
  now?: Date;
  idempotencyKey?: string;
  reservationMicroUsd?: number;
  dailyLimitMicroUsd?: number;
}): Promise<BudgetReservationResult> {
  const client = options?.client ?? createDefaultRedisClient();
  const keys = getUtcBudgetKeys(options?.now, options?.idempotencyKey);
  const reservationMicroUsd =
    options?.reservationMicroUsd ?? RESERVATION_MICRO_USD;
  const dailyLimitMicroUsd =
    options?.dailyLimitMicroUsd ?? DAILY_LIMIT_MICRO_USD;

  const raw = await client.eval(
    RESERVE_SCRIPT,
    [keys.budgetKey, keys.idempKey],
    [reservationMicroUsd, dailyLimitMicroUsd, keys.ttlSeconds, keys.hasIdemp]
  );

  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error("Unexpected response from budget reservation store.");
  }

  return {
    allowed: Number(raw[0]) === 1,
    reservedMicroUsd: Number(raw[1]),
    limitMicroUsd: dailyLimitMicroUsd,
    reservationPerRequestMicroUsd: reservationMicroUsd,
    deduplicated: Number(raw[2] ?? 0) === 1,
    dateUtc: keys.dateUtc,
  };
}

export function estimateGeminiUsageMicroUsd(
  inputTokens: number,
  outputTokens: number
): number {
  // Conservative rate: $0.50 / 1M input, $3.00 / 1M output (covers Flash-class extraction with margin)
  const inputCostUsd = (Math.max(0, inputTokens) / 1_000_000) * 0.5;
  const outputCostUsd = (Math.max(0, outputTokens) / 1_000_000) * 3.0;
  return Math.max(100, Math.ceil((inputCostUsd + outputCostUsd) * 1_000_000));
}

export async function reconcileDailyBudgetUsage(options: {
  actualMicroUsd: number;
  reservedMicroUsd?: number;
  client?: RedisEvalClient;
  now?: Date;
}): Promise<{
  finalReservedMicroUsd: number;
  actualTotalMicroUsd: number;
  requestCount: number;
} | null> {
  try {
    const client = options.client ?? createDefaultRedisClient();
    const keys = getUtcBudgetKeys(options.now);
    const reserved = options.reservedMicroUsd ?? RESERVATION_MICRO_USD;
    const actual = Math.max(0, Math.round(options.actualMicroUsd));

    const raw = await client.eval(
      RECONCILE_SCRIPT,
      [keys.budgetKey, keys.actualKey, keys.countKey],
      [reserved, actual, keys.ttlSeconds]
    );

    if (!Array.isArray(raw) || raw.length < 3) {
      return null;
    }

    return {
      finalReservedMicroUsd: Number(raw[0]),
      actualTotalMicroUsd: Number(raw[1]),
      requestCount: Number(raw[2]),
    };
  } catch {
    // Non-fatal: conservative reservation remains intact (fail-closed bias).
    return null;
  }
}
