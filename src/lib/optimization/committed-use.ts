import { roundUsd } from "../cost-engine";
import type { CommittedUseStrategyResult } from "../../types/optimization";
import type { Workload } from "../../types/workload";

export const METERLINE_COMMITTED_USE_DISCOUNT = 0.2;

export function evaluateCommittedUse(
  workload: Workload,
  applicableBaseline: number
): {
  result: CommittedUseStrategyResult;
  finalMonthlyCost: number;
} {
  const eligible =
    workload.committedUseEligible !== false && applicableBaseline > 0;

  if (!eligible) {
    return {
      result: {
        id: "committed_use",
        title: "Meterline committed-use pricing",
        status: "not_applicable",
        applied: false,
        applicableBaseline,
        discountRate: METERLINE_COMMITTED_USE_DISCOUNT,
        projectedCost: applicableBaseline,
        appliedSavings: 0,
        savingsPercentage: 0,
        assumptions: [],
        eligibilityNotes:
          applicableBaseline <= 0
            ? "No remaining eligible spend after prior optimizations."
            : "Workload marked ineligible for committed-use pricing.",
      },
      finalMonthlyCost: applicableBaseline,
    };
  }

  const appliedSavings = roundUsd(
    applicableBaseline * METERLINE_COMMITTED_USE_DISCOUNT
  );
  const projectedCost = roundUsd(applicableBaseline - appliedSavings);

  return {
    result: {
      id: "committed_use",
      title: "Meterline committed-use pricing",
      status: "applied",
      applied: true,
      applicableBaseline,
      discountRate: METERLINE_COMMITTED_USE_DISCOUNT,
      projectedCost,
      appliedSavings,
      savingsPercentage: 20,
      assumptions: [
        "Flat 20% Meterline committed-use reduction applied only to remaining post-optimization spend ($" +
          applicableBaseline.toFixed(2) +
          ") rather than raw Day-0 baseline.",
        "Prevents double-counting savings already captured by downgrade, caching, batch, and routing.",
      ],
      eligibilityNotes:
        "Subject to a Meterline committed-use spend agreement; does not stack on top of external enterprise custom contracts.",
    },
    finalMonthlyCost: projectedCost,
  };
}
