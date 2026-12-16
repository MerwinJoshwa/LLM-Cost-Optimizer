import { NextResponse } from "next/server";
import { getPublicReportByShareId } from "../../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../../src/lib/database/client";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareId: string }> }
) {
  try {
    const { shareId } = await context.params;
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database persistence is not configured." },
        { status: 503 }
      );
    }

    const report = await getPublicReportByShareId(shareId);
    if (!report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load report." },
      { status: 500 }
    );
  }
}
