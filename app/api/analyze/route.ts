import { NextResponse } from "next/server";
import { z } from "zod";
import { workloadSchema } from "../../../src/lib/workload-validation";
import { optimizePortfolio } from "../../../src/lib/optimization/engine";
import { saveAnalysisSession } from "../../../src/lib/database/repositories";
import { checkRateLimit, getClientIp } from "../../../src/lib/security/rate-limit";
import type { Workload } from "../../../src/types/workload";

const analyzeRequestSchema = z.object({
  sessionId: z.string().uuid().optional().nullable(),
  workloads: z
    .array(
      workloadSchema.extend({
        id: z.string().min(1).max(100),
      })
    )
    .min(1, "Provide at least one workload to analyze.")
    .max(50, "Maximum 50 workloads per analysis request."),
});

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit({
      key: `analyze:${getClientIp(request)}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = analyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid workload payload.",
        },
        { status: 400 }
      );
    }

    const workloads: Workload[] = parsed.data.workloads;
    const optimization = optimizePortfolio(workloads);

    let persistence = {
      persisted: false,
      sessionId: parsed.data.sessionId ?? "",
    };

    try {
      persistence = await saveAnalysisSession({
        sessionId: parsed.data.sessionId,
        workloads,
        optimization,
      });
    } catch {
      // Deterministic calculation succeeds even if DB persistence fails/is unavailable;
      // surface persistence=false honestly.
    }

    return NextResponse.json({
      success: true,
      sessionId: persistence.sessionId || null,
      persisted: persistence.persisted,
      optimization,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze workloads." },
      { status: 500 }
    );
  }
}
