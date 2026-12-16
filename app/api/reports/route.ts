import { NextResponse } from "next/server";
import { z } from "zod";
import { workloadSchema } from "../../../src/lib/workload-validation";
import { optimizePortfolio } from "../../../src/lib/optimization/engine";
import { getModelPricing } from "../../../src/lib/pricing";
import {
  buildSanitizedPublicReport,
  generateUnguessableShareId,
} from "../../../src/lib/reports/sanitize";
import {
  createPublicReportRecord,
  saveAnalysisSession,
  trackAnalyticsEventRecord,
} from "../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../src/lib/database/client";
import { checkRateLimit, getClientIp } from "../../../src/lib/security/rate-limit";
import type { Workload } from "../../../src/types/workload";

const createReportSchema = z.object({
  title: z.string().trim().max(120).optional(),
  sessionId: z.string().uuid().optional().nullable(),
  workloads: z
    .array(
      workloadSchema.extend({
        id: z.string().min(1).max(100),
      })
    )
    .min(1, "Add at least one workload before generating a report.")
    .max(50),
});

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit({
      key: `reports:${getClientIp(request)}`,
      limit: 20,
      windowSeconds: 60,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many report generation requests. Try again shortly." },
        { status: 429 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Database persistence (DATABASE_URL) is required to publish shareable public reports.",
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report input." },
        { status: 400 }
      );
    }

    const workloads: Workload[] = parsed.data.workloads;
    const optimization = optimizePortfolio(workloads);

    const uniquePricingKeys = new Map<string, ReturnType<typeof getModelPricing>>();
    for (const w of workloads) {
      const p = getModelPricing(w.provider, w.model);
      uniquePricingKeys.set(`${p.provider}::${p.model}`, p);
    }

    const pricingReferences = Array.from(uniquePricingKeys.values()).map((p) => ({
      provider: p.provider,
      model: p.model,
      inputPricePerMillion: p.inputPricePerMillion,
      outputPricePerMillion: p.outputPricePerMillion,
      sourceUrl: p.sourceUrl ?? "https://openai.com/api/pricing/",
      lastVerifiedDate: p.lastVerifiedDate ?? "2026-12-15",
    }));

    const sanitizedPayload = buildSanitizedPublicReport({
      title: parsed.data.title,
      workloads,
      optimization,
      pricingReferences,
    });

    const sessionResult = await saveAnalysisSession({
      sessionId: parsed.data.sessionId,
      workloads,
      optimization,
    });

    const shareId = generateUnguessableShareId();
    const record = await createPublicReportRecord({
      shareId,
      sessionId: sessionResult.sessionId,
      payload: sanitizedPayload,
    });

    await trackAnalyticsEventRecord({
      eventName: "report_generated",
      sessionId: sessionResult.sessionId,
      metadata: {
        workloadCount: workloads.length,
        baselineMonthlyCost: optimization.baselineMonthlyCost,
        totalMonthlySavings: optimization.totalMonthlySavings,
      },
    }).catch(() => false);

    return NextResponse.json(
      {
        success: true,
        shareId: record.shareId,
        url: `/reports/${record.shareId}`,
        createdAt: record.createdAt,
        report: sanitizedPayload,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not publish optimization report." },
      { status: 500 }
    );
  }
}
