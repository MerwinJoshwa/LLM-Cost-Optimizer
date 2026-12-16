import { NextResponse } from "next/server";
import { MODEL_PRICING } from "../../../src/data/model-pricing";
import { isDatabaseConfigured } from "../../../src/lib/database/client";

export async function GET() {
  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN
  );

  return NextResponse.json({
    status: "ok",
    pricingCatalogModels: MODEL_PRICING.length,
    aiExtractionConfigured: aiConfigured,
    databaseConfigured: isDatabaseConfigured(),
  });
}
