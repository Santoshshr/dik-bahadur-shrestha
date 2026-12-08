import { NextRequest, NextResponse } from "next/server";
import { enforcePublicRateLimit, toPublicVentureDto } from "../../../lib/api-security";
import { getPublishedVentures } from "../../../lib/ventures-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rateLimited = await enforcePublicRateLimit(request, "ventures");
  if (rateLimited) return rateLimited;

  try {
    const ventures = (await getPublishedVentures()).map(toPublicVentureDto);
    return NextResponse.json({ ventures });
  } catch {
    return NextResponse.json(
      { error: "Failed to load ventures." },
      { status: 500 }
    );
  }
}

