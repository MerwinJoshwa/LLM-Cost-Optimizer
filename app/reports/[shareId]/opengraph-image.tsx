import { ImageResponse } from "next/og";
import { getPublicReportByShareId } from "../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../src/lib/database/client";

export const alt = "Meterline LLM Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;

  let title = "Meterline LLM Cost Optimization Report";
  let baseline = "$0.00";
  let optimized = "$0.00";
  let monthlySavings = "$0.00";
  let annualSavings = "$0.00";
  let pct = "0%";
  let workloadCount = 0;

  if (isDatabaseConfigured()) {
    const record = await getPublicReportByShareId(shareId).catch(() => null);
    if (record) {
      const opt = record.payload.optimization;
      title = record.payload.title;
      baseline = `$${opt.baselineMonthlyCost.toFixed(2)}`;
      optimized = `$${opt.optimizedMonthlyCost.toFixed(2)}`;
      monthlySavings = `$${opt.totalMonthlySavings.toFixed(2)}`;
      annualSavings = `$${opt.totalAnnualSavings.toFixed(2)}`;
      pct = `${opt.totalSavingsPercentage.toFixed(0)}%`;
      workloadCount = record.payload.workloads.length;
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#faf9f6",
          padding: "56px 64px",
          color: "#14171a",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700, color: "#0f5c6e" }}>
            Meterline · LLM FinOps Report
          </div>
          <div
            style={{
              fontSize: 20,
              color: "#464e56",
              backgroundColor: "#f3f1ec",
              padding: "8px 18px",
              borderRadius: 8,
            }}
          >
            {workloadCount} workload{workloadCount === 1 ? "" : "s"} analyzed
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 38, fontWeight: 600, color: "#14171a" }}>
            {title}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 20,
              color: "#145a3a",
            }}
          >
            <span style={{ fontSize: 84, fontWeight: 700 }}>
              {monthlySavings}/mo saved
            </span>
            <span style={{ fontSize: 36, fontWeight: 600 }}>({pct} off)</span>
          </div>
          <div style={{ fontSize: 28, color: "#464e56" }}>
            Annualized savings: {annualSavings}/yr · {baseline}/mo → {optimized}/mo
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #e4e1d8",
            paddingTop: 24,
            fontSize: 20,
            color: "#656e78",
          }}
        >
          <span>Deterministic rate-card analysis · PII stripped</span>
          <span>Understand your AI spending. Optimize every token.</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
