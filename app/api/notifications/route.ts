import { NextResponse } from "next/server";
import { z } from "zod";
import { PROVIDER_ENUM } from "../../../src/lib/workload-validation";
import {
  createNotificationRequestRecord,
  trackAnalyticsEventRecord,
} from "../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../src/lib/database/client";
import { checkRateLimit, getClientIp } from "../../../src/lib/security/rate-limit";

const notificationSchema = z.object({
  requestType: z.enum([
    "committed_use_contact",
    "price_drop_alert",
    "report_saved",
  ]),
  email: z
    .string()
    .trim()
    .email("Enter a valid work or personal email address."),
  company: z.string().trim().max(120).optional().nullable(),
  role: z.string().trim().max(120).optional().nullable(),
  monthlySpendBand: z.string().trim().max(60).optional().nullable(),
  estimatedMonthlySpend: z.number().nonnegative().optional().nullable(),
  estimatedMonthlySavings: z.number().nonnegative().optional().nullable(),
  providers: z.array(PROVIDER_ENUM).max(6).default([]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const rate = await checkRateLimit({
      key: `notify:${getClientIp(request)}`,
      limit: 10,
      windowSeconds: 60,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Database persistence (DATABASE_URL) is not configured yet. Configure Neon PostgreSQL to save contact and price-drop requests.",
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = notificationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request payload." },
        { status: 400 }
      );
    }

    const saved = await createNotificationRequestRecord(parsed.data);

    await trackAnalyticsEventRecord({
      eventName:
        parsed.data.requestType === "committed_use_contact"
          ? "committed_use_contact_requested"
          : "price_drop_notification_requested",
      metadata: {
        providers: parsed.data.providers,
      },
    }).catch(() => false);

    return NextResponse.json(
      {
        success: true,
        id: saved.id,
        createdAt: saved.createdAt,
        message:
          parsed.data.requestType === "committed_use_contact"
            ? "Committed-use inquiry recorded. No purchase or billing obligation has been created."
            : "Price-drop alert preference saved.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not submit your request." },
      { status: 500 }
    );
  }
}
