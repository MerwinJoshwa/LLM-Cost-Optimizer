import { describe, it, expect } from "vitest";
import {
  multiWorkloadExtractionSchema,
  workloadExtractionSchema,
} from "./workload-extraction-schema";
import {
  reserveDailyBudget,
  reconcileDailyBudgetUsage,
  type RedisEvalClient,
} from "./daily-budget";

describe("LLM workload extraction Zod validation", () => {
  it("accepts a valid structured extraction with null/missing fields", () => {
    const valid = {
      name: "Customer Support",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 2_000_000,
      monthlyOutputTokens: 500_000,
      requestsPerMonth: 20_000,
      cachingEligible: null,
      batchEligible: null,
      inferredFields: ["name"],
      missingFields: ["cachingEligible", "batchEligible"],
    };

    const parsed = workloadExtractionSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid provider, negative tokens, and unexpected extra fields", () => {
    const invalidProvider = workloadExtractionSchema.safeParse({
      name: "Test",
      provider: "UnknownProvider",
      model: "model-x",
      monthlyInputTokens: 1000,
      monthlyOutputTokens: 100,
      requestsPerMonth: 10,
      cachingEligible: true,
      batchEligible: false,
      inferredFields: [],
      missingFields: [],
    });
    expect(invalidProvider.success).toBe(false);

    const negativeTokens = workloadExtractionSchema.safeParse({
      name: "Test",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: -500,
      monthlyOutputTokens: 100,
      requestsPerMonth: 10,
      cachingEligible: true,
      batchEligible: false,
      inferredFields: [],
      missingFields: [],
    });
    expect(negativeTokens.success).toBe(false);

    const unexpectedField = workloadExtractionSchema.safeParse({
      name: "Test",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 1000,
      monthlyOutputTokens: 100,
      requestsPerMonth: 10,
      cachingEligible: true,
      batchEligible: false,
      inferredFields: [],
      missingFields: [],
      estimatedCostUsd: 999,
    });
    expect(unexpectedField.success).toBe(false);
  });

  it("validates multi-line plain-English extractions and rejects empty workloads array", () => {
    const multi = multiWorkloadExtractionSchema.safeParse({
      workloads: [
        {
          name: "Support Bot",
          provider: "OpenAI",
          model: "gpt-4.1",
          monthlyInputTokens: 60_000_000,
          monthlyOutputTokens: 12_000_000,
          requestsPerMonth: 40_000,
          cachingEligible: true,
          batchEligible: false,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cacheableInputShare: 0.7,
          batchEligibleShare: 0,
          inferredFields: ["monthlyInputTokens", "monthlyOutputTokens"],
          missingFields: [],
        },
        {
          name: "Nightly Ticket Tagging",
          provider: "Mistral",
          model: "mistral-small-4",
          monthlyInputTokens: null,
          monthlyOutputTokens: null,
          requestsPerMonth: 200_000,
          cachingEligible: false,
          batchEligible: true,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          cacheableInputShare: null,
          batchEligibleShare: 1.0,
          inferredFields: ["taskType", "batchEligible"],
          missingFields: ["monthlyInputTokens", "monthlyOutputTokens"],
        },
      ],
    });
    expect(multi.success).toBe(true);

    const empty = multiWorkloadExtractionSchema.safeParse({ workloads: [] });
    expect(empty.success).toBe(false);
  });
});

describe("Shared $5/day Redis budget enforcement", () => {
  it("rejects requests when daily budget is exhausted and deduplicates retries", async () => {
    let budgetUsed = 0;
    const idemp = new Set<string>();

    const mockRedis: RedisEvalClient = {
      async eval(script, keys, args) {
        if (script.includes("INCRBY") && keys.length === 2) {
          const amount = Number(args[0]);
          const limit = Number(args[1]);
          const hasIdemp = args[3] === "1";
          if (hasIdemp && idemp.has(keys[1])) {
            return [1, budgetUsed, 1];
          }
          if (budgetUsed + amount > limit) {
            return [0, budgetUsed, 0];
          }
          budgetUsed += amount;
          if (hasIdemp) idemp.add(keys[1]);
          return [1, budgetUsed, 0];
        }
        return [budgetUsed, 0, 1];
      },
    };

    // Reserve with idempotency key twice -> charged only once
    const r1 = await reserveDailyBudget({
      client: mockRedis,
      idempotencyKey: "req-abc",
      reservationMicroUsd: 2_500_000,
      dailyLimitMicroUsd: 5_000_000,
    });
    const r2 = await reserveDailyBudget({
      client: mockRedis,
      idempotencyKey: "req-abc",
      reservationMicroUsd: 2_500_000,
      dailyLimitMicroUsd: 5_000_000,
    });
    expect(r1.allowed).toBe(true);
    expect(r1.deduplicated).toBe(false);
    expect(r2.allowed).toBe(true);
    expect(r2.deduplicated).toBe(true);
    expect(budgetUsed).toBe(2_500_000);

    // Next reservation brings total to $5.00 limit
    const r3 = await reserveDailyBudget({
      client: mockRedis,
      reservationMicroUsd: 2_500_000,
      dailyLimitMicroUsd: 5_000_000,
    });
    expect(r3.allowed).toBe(true);

    // Exhausted -> rejected
    const r4 = await reserveDailyBudget({
      client: mockRedis,
      reservationMicroUsd: 50_000,
      dailyLimitMicroUsd: 5_000_000,
    });
    expect(r4.allowed).toBe(false);
  });

  it("handles concurrent reservations without exceeding the daily cap", async () => {
    let budgetUsed = 0;
    const mockRedis: RedisEvalClient = {
      async eval(_script, _keys, args) {
        const amount = Number(args[0]);
        const limit = Number(args[1]);
        if (budgetUsed + amount > limit) {
          return [0, budgetUsed, 0];
        }
        budgetUsed += amount;
        return [1, budgetUsed, 0];
      },
    };

    // 5 concurrent $0.05 requests against a $0.15 cap -> exactly 3 allowed, 2 rejected
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        reserveDailyBudget({
          client: mockRedis,
          reservationMicroUsd: 50_000,
          dailyLimitMicroUsd: 150_000,
        })
      )
    );

    const allowedCount = results.filter((r) => r.allowed).length;
    expect(allowedCount).toBe(3);
    expect(budgetUsed).toBe(150_000);
  });

  it("fails closed when Redis is unavailable", async () => {
    const brokenRedis: RedisEvalClient = {
      async eval() {
        throw new Error("ECONNREFUSED");
      },
    };

    await expect(
      reserveDailyBudget({ client: brokenRedis })
    ).rejects.toThrow(/ECONNREFUSED/);

    const reconciled = await reconcileDailyBudgetUsage({
      client: brokenRedis,
      actualMicroUsd: 1000,
    });
    expect(reconciled).toBeNull();
  });
});
