import { describe, it, expect } from "vitest";
import {
  buildSanitizedPublicReport,
  generateUnguessableShareId,
  stripPiiText,
} from "./sanitize";
import { optimizePortfolio } from "../optimization/engine";
import type { Workload } from "../../types/workload";

describe("Public report PII sanitization", () => {
  it("strips emails, API keys, and phone numbers from public report text", () => {
    const raw =
      "Acme Support for alice@acme.com key sk-proj1234567890abcdef and +1 415-555-0199";
    const cleaned = stripPiiText(raw);

    expect(cleaned).not.toContain("alice@acme.com");
    expect(cleaned).not.toContain("sk-proj1234567890abcdef");
    expect(cleaned).not.toContain("415-555-0199");
    expect(cleaned).toContain("[redacted-email]");
    expect(cleaned).toContain("[redacted-secret]");
  });

  it("generates unguessable share IDs and removes internal workload IDs from public payloads", () => {
    const shareId = generateUnguessableShareId();
    expect(shareId.length).toBeGreaterThanOrEqual(20);

    const workloads: Workload[] = [
      {
        id: "internal-secret-id-999",
        name: "Support Bot (contact bob@company.io)",
        provider: "OpenAI",
        model: "gpt-4.1",
        monthlyInputTokens: 2_000_000,
        monthlyOutputTokens: 500_000,
        requestsPerMonth: 10_000,
        cachingEligible: false,
        batchEligible: false,
      },
    ];

    const optimization = optimizePortfolio(workloads);
    const report = buildSanitizedPublicReport({
      title: "Report for bob@company.io",
      workloads,
      optimization,
      pricingReferences: [],
    });

    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain("bob@company.io");
    expect(serialized).not.toContain("internal-secret-id-999");
  });
});
