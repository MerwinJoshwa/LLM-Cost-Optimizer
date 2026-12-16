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
  createNotificationRequestRecord,
  createPublicReportRecord,
  saveAnalysisSession,
  trackAnalyticsEventRecord,
} from "../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../src/lib/database/client";
import { sendReportLinkEmail } from "../../../src/lib/email/resend";
import { checkRateLimit, getClientIp } from "../../../src/lib/security/rate-limit";
import type { Workload } from "../../../src/types/workload";

const createReportSchema = z.object({
  title: z.string().trim().max(120).optional(),
  sessionId: z.string().uuid().optional().nullable(),
  email: z.string().trim().email("Enter a valid email address.").optional(),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  monthlySpendBand: z.string().trim().max(60).optional(),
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

    const uniquePricingKeys = new Map<
      string,
      ReturnType<typeof getModelPricing>
    >();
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
      lastVerifiedDate: p.lastVerifiedDate ?? "2026-12-16",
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

    const reportPath = `/reports/${record.shareId}`;
    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://meterline.vercel.app";
    const fullUrl = `${origin.replace(/\/$/, "")}${reportPath}`;

    let emailDelivery: {
      sent: boolean;
      provider: "resend" | "none";
      reason?: string;
    } = { sent: false, provider: "none" };

    if (parsed.data.email) {
      await createNotificationRequestRecord({
        requestType: "report_saved",
        email: parsed.data.email,
        company: parsed.data.company ?? null,
        role: parsed.data.role ?? null,
        monthlySpendBand: parsed.data.monthlySpendBand ?? null,
        estimatedMonthlySpend: optimization.baselineMonthlyCost,
        estimatedMonthlySavings: optimization.totalMonthlySavings,
        providers: Array.from(new Set(workloads.map((w) => w.provider))),
        notes: `Report shareId: ${record.shareId}`,
      }).catch(() => undefined);

      emailDelivery = await sendReportLinkEmail({
        to: parsed.data.email,
        reportTitle: sanitizedPayload.title,
        reportUrl: fullUrl,
        baselineMonthlyUsd: optimization.baselineMonthlyCost,
        optimizedMonthlyUsd: optimization.optimizedMonthlyCost,
        monthlySavingsUsd: optimization.totalMonthlySavings,
      });
    }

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
        url: reportPath,
        createdAt: record.createdAt,
        emailDelivery,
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
