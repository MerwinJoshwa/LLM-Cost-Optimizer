import { NextResponse } from "next/server";
import { getAnalysisSession } from "../../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../../src/lib/database/client";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await context.params;
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database persistence is not configured." },
        { status: 503 }
      );
    }

    const session = await getAnalysisSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Analysis session not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: session,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not retrieve session." },
      { status: 500 }
    );
  }
}
