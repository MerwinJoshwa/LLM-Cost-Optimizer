import { describe, it, expect } from "vitest";
import {
  calculateWorkloadCost,
  calculateTotalMonthlyCost,
  calculateCostBreakdowns,
} from "./cost-engine";
import type { Workload } from "../types/workload";

const sampleWorkload: Workload = {
  id: "test-1",
  name: "Customer Support",
  provider: "OpenAI",
  model: "gpt-4.1",
  monthlyInputTokens: 1_000_000,
  monthlyOutputTokens: 500_000,
  requestsPerMonth: 10_000,
  cachingEligible: false,
  batchEligible: false,
};

describe("Cost engine", () => {
  it("calculates input cost correctly", () => {
    const result = calculateWorkloadCost(sampleWorkload);
    expect(result.inputCost).toBeCloseTo(2);
  });

  it("calculates output cost correctly", () => {
    const result = calculateWorkloadCost(sampleWorkload);
    expect(result.outputCost).toBeCloseTo(4);
  });

  it("calculates total workload cost correctly", () => {
    const result = calculateWorkloadCost(sampleWorkload);
    expect(result.totalCost).toBeCloseTo(6);
  });

  it("calculates total monthly cost for multiple workloads", () => {
    const result = calculateTotalMonthlyCost([
      sampleWorkload,
      { ...sampleWorkload, id: "test-2" },
    ]);

    expect(result).toBeCloseTo(12);
  });

  it("returns an empty breakdown for no workloads", () => {
    expect(calculateCostBreakdowns([])).toEqual([]);
  });

  it("returns zero total for no workloads", () => {
    expect(calculateTotalMonthlyCost([])).toBe(0);
  });

  it("returns the correct workload name", () => {
    const result = calculateWorkloadCost(sampleWorkload);
    expect(result.workloadName).toBe("Customer Support");
  });

  it("throws on unsupported or invalid provider/model pricing", () => {
    expect(() =>
      calculateWorkloadCost({
        ...sampleWorkload,
        model: "non-existent-model-xyz",
      })
    ).toThrow(/Verified pricing unavailable/);
  });

  it("throws on invalid negative token counts or zero requests", () => {
    expect(() =>
      calculateWorkloadCost({
        ...sampleWorkload,
        monthlyInputTokens: -100,
      })
    ).toThrow(/non-negative/);

    expect(() =>
      calculateWorkloadCost({
        ...sampleWorkload,
        requestsPerMonth: 0,
      })
    ).toThrow(/greater than zero/);
  });
});
