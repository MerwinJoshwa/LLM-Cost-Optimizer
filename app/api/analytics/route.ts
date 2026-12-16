import { NextResponse } from "next/server";
import { z } from "zod";
import { trackAnalyticsEventRecord } from "../../../src/lib/database/repositories";
import { checkRateLimit, getClientIp } from "../../../src/lib/security/rate-limit";

const analyticsSchema = z.object({
  eventName: z.enum([
    "workload_analysis_started",
    "workload_analysis_completed",
    "report_generated",
    "committed_use_cta_clicked",
    "price_drop_requested",
  ]),
  sessionId: z.string().uuid().optional().nullable(),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit({
      key: `analytics:${getClientIp(request)}`,
      limit: 60,
      windowSeconds: 60,
    });
    if (!rate.allowed) {
      return NextResponse.json({ recorded: false }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    const parsed = analyticsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event." }, { status: 400 });
    }

    const recorded = await trackAnalyticsEventRecord(parsed.data).catch(
      () => false
    );

    return NextResponse.json({ recorded });
  } catch {
    return NextResponse.json({ recorded: false }, { status: 200 });
  }
}
