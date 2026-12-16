import { describe, it, expect } from "vitest";
import { optimizePortfolio, optimizeWorkload } from "./engine";
import type { Workload } from "../../types/workload";

describe("Deterministic Optimization Engine", () => {
  it("requires explicit user approval before applying model downgrade savings", () => {
    const base: Workload = {
      id: "w-downgrade",
      name: "Support Classification",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 10_000_000,
      monthlyOutputTokens: 2_000_000,
      requestsPerMonth: 10_000,
      cachingEligible: false,
      batchEligible: false,
      downgradeApproved: false,
      committedUseEligible: false,
    };

    const unapproved = optimizeWorkload(base);
    expect(unapproved.strategies.modelDowngrade.status).toBe(
      "recommended_pending_approval"
    );
    expect(unapproved.strategies.modelDowngrade.applied).toBe(false);
    expect(unapproved.strategies.modelDowngrade.appliedSavings).toBe(0);
    expect(unapproved.strategies.modelDowngrade.potentialSavings).toBeGreaterThan(
      0
    );
    expect(unapproved.finalOptimizedMonthlyCost).toBeCloseTo(36, 4);

    const approved = optimizeWorkload({ ...base, downgradeApproved: true });
    expect(approved.strategies.modelDowngrade.applied).toBe(true);
    // gpt-4.1 ($36) -> gpt-4.1-mini: 10M*$0.40 + 2M*$1.60 = $4 + $3.20 = $7.20
    expect(approved.strategies.modelDowngrade.projectedCost).toBeCloseTo(7.2, 4);
    expect(approved.strategies.modelDowngrade.appliedSavings).toBeCloseTo(
      28.8,
      4
    );
    expect(approved.finalOptimizedMonthlyCost).toBeCloseTo(7.2, 4);
  });

  it("enforces provider minimum prefix token thresholds for prompt caching", () => {
    const tooShortPrefix: Workload = {
      id: "w-short-cache",
      name: "Short Prompts",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 2_000_000,
      monthlyOutputTokens: 500_000,
      requestsPerMonth: 20_000, // 100 tokens/req -> below OpenAI 1,024 min
      cachingEligible: true,
      batchEligible: false,
      committedUseEligible: false,
    };

    const shortRes = optimizeWorkload(tooShortPrefix);
    expect(shortRes.strategies.promptCaching.applied).toBe(false);
    expect(shortRes.strategies.promptCaching.eligible).toBe(false);

    const longPrefix: Workload = {
      ...tooShortPrefix,
      id: "w-long-cache",
      monthlyInputTokens: 40_000_000, // 2,000 tokens/req * 0.65 = 1,300 >= 1,024
      cacheableInputShare: 0.65,
      cacheHitRate: 0.8,
    };

    const longRes = optimizeWorkload(longPrefix);
    expect(longRes.strategies.promptCaching.applied).toBe(true);
    // Uncached: 14M * $2 = $28
    // Write: 5.2M * $2 = $10.40
    // Read: 20.8M * $0.50 = $10.40 -> new input = $48.80 vs $80 baseline -> savings = $31.20
    expect(longRes.strategies.promptCaching.appliedSavings).toBeCloseTo(
      31.2,
      4
    );
  });

  it("prevents illegal caching + batch stacking on OpenAI while allowing valid stacking on Anthropic", () => {
    const openAiBoth: Workload = {
      id: "w-openai-both",
      name: "OpenAI High Input Caching + Batch",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 50_000_000, // 5,000 tokens/req
      monthlyOutputTokens: 1_000_000, // light output so caching beats batch
      requestsPerMonth: 10_000,
      cachingEligible: true,
      cacheableInputShare: 0.8,
      cacheHitRate: 0.9,
      batchEligible: true,
      batchEligibleShare: 1.0,
      committedUseEligible: false,
    };

    const openAiRes = optimizeWorkload(openAiBoth);
    expect(openAiRes.strategies.promptCaching.applied).toBe(true);
    // On OpenAI with 80% cacheable & 90% hit, input caching beats 50% batch; batch must NOT stack
    expect(openAiRes.strategies.batchProcessing.status).toBe(
      "skipped_conflict"
    );
    expect(openAiRes.strategies.batchProcessing.appliedSavings).toBe(0);

    const anthropicBoth: Workload = {
      ...openAiBoth,
      id: "w-anth-both",
      provider: "Anthropic",
      model: "claude-sonnet-5-5",
    };

    const anthRes = optimizeWorkload(anthropicBoth);
    expect(anthRes.strategies.promptCaching.applied).toBe(true);
    expect(anthRes.strategies.batchProcessing.applied).toBe(true);
    expect(anthRes.strategies.batchProcessing.stacksWithCaching).toBe(true);
    expect(anthRes.strategies.batchProcessing.appliedSavings).toBeGreaterThan(
      0
    );
  });

  it("calculates segment-aware smart routing without double-counting prior strategies", () => {
    const routed: Workload = {
      id: "w-routing",
      name: "Mixed Complexity Agent",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: 20_000_000,
      monthlyOutputTokens: 5_000_000,
      requestsPerMonth: 10_000,
      cachingEligible: false,
      batchEligible: false,
      routingEnabled: true,
      committedUseEligible: true,
    };

    const res = optimizeWorkload(routed);
    expect(res.strategies.smartRouting.applied).toBe(true);
    expect(res.strategies.smartRouting.segments).toHaveLength(3);
    expect(res.strategies.committedUse.applied).toBe(true);
    // Committed-use 20% must apply ONLY to post-routing spend, never raw baseline
    expect(res.strategies.committedUse.applicableBaseline).toBeCloseTo(
      res.baselineMonthlyCost - res.strategies.smartRouting.appliedSavings,
      4
    );
    expect(res.baselineMonthlyCost - res.totalMonthlySavings).toBeCloseTo(
      res.finalOptimizedMonthlyCost,
      4
    );
  });

  it("classifies >$1000/mo as high_savings and <$50/mo as no_significant_savings", () => {
    const highPortfolio = optimizePortfolio([
      {
        id: "w-high",
        name: "Enterprise Rag",
        provider: "Anthropic",
        model: "claude-opus-5-5",
        monthlyInputTokens: 400_000_000,
        monthlyOutputTokens: 40_000_000,
        requestsPerMonth: 50_000,
        cachingEligible: true,
        batchEligible: true,
        downgradeApproved: true,
        committedUseEligible: true,
      },
    ]);
    expect(highPortfolio.totalMonthlySavings).toBeGreaterThan(1000);
    expect(highPortfolio.conversionState).toBe("high_savings");

    const lowPortfolio = optimizePortfolio([
      {
        id: "w-low",
        name: "Tiny Internal Bot",
        provider: "OpenAI",
        model: "gpt-4.1-nano",
        monthlyInputTokens: 1_000_000,
        monthlyOutputTokens: 200_000,
        requestsPerMonth: 2_000,
        cachingEligible: false,
        batchEligible: false,
        committedUseEligible: true,
      },
    ]);
    expect(lowPortfolio.totalMonthlySavings).toBeLessThan(50);
    expect(lowPortfolio.conversionState).toBe("no_significant_savings");
  });

  it("supports all 6 providers, respects qualityRequirement, and returns top 3 model options", () => {
    const sixProviderWorkloads: Workload[] = [
      {
        id: "p-openai",
        name: "OpenAI Support",
        provider: "OpenAI",
        model: "gpt-4.1",
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        monthlyInputTokens: 10_000_000,
        monthlyOutputTokens: 2_000_000,
        requestsPerMonth: 10_000,
        cachingEligible: false,
        batchEligible: false,
      },
      {
        id: "p-anthropic",
        name: "Anthropic Coding",
        provider: "Anthropic",
        model: "claude-opus-5-5",
        taskType: "code_generation",
        qualityRequirement: "good_enough",
        monthlyInputTokens: 5_000_000,
        monthlyOutputTokens: 1_000_000,
        requestsPerMonth: 5_000,
        cachingEligible: false,
        batchEligible: false,
      },
      {
        id: "p-google",
        name: "Gemini RAG",
        provider: "Google",
        model: "gemini-2.5-pro",
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        monthlyInputTokens: 5_000_000,
        monthlyOutputTokens: 1_000_000,
        requestsPerMonth: 5_000,
        cachingEligible: false,
        batchEligible: false,
      },
      {
        id: "p-mistral",
        name: "Mistral Summarizer",
        provider: "Mistral",
        model: "mistral-large-4",
        taskType: "summarisation",
        qualityRequirement: "cheapest_that_works",
        monthlyInputTokens: 5_000_000,
        monthlyOutputTokens: 1_000_000,
        requestsPerMonth: 5_000,
        cachingEligible: false,
        batchEligible: true,
      },
      {
        id: "p-deepseek",
        name: "DeepSeek Pipeline",
        provider: "DeepSeek",
        model: "deepseek-v4-pro",
        taskType: "code_generation",
        qualityRequirement: "good_enough",
        monthlyInputTokens: 5_000_000,
        monthlyOutputTokens: 1_000_000,
        requestsPerMonth: 5_000,
        cachingEligible: true,
        batchEligible: false,
      },
      {
        id: "p-groq",
        name: "Groq Classifier",
        provider: "Groq",
        model: "llama-3.3-70b-versatile",
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        monthlyInputTokens: 5_000_000,
        monthlyOutputTokens: 1_000_000,
        requestsPerMonth: 5_000,
        cachingEligible: false,
        batchEligible: true,
      },
    ];

    const portfolio = optimizePortfolio(sixProviderWorkloads);
    expect(portfolio.workloadCount).toBe(6);
    expect(portfolio.byProvider).toHaveLength(6);

    for (const item of portfolio.workloads) {
      expect(item.topModelOptions.length).toBeGreaterThanOrEqual(2);
      expect(item.topModelOptions.length).toBeLessThanOrEqual(3);
    }

    // must_stay_frontier should never recommend a budget/mid downgrade
    const frontierRes = portfolio.workloads[0];
    if (frontierRes.strategies.modelDowngrade.recommendedModel) {
      const recOpt = frontierRes.topModelOptions.find((o) => o.isRecommended);
      expect(recOpt?.tier).toBe("flagship");
    }
  });
});
