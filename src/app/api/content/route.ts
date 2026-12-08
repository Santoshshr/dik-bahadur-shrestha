import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../lib/admin-auth";
import { enforcePublicRateLimit, parseJsonBodySafely } from "../../../lib/api-security";
import {
  getFrontendContent,
  sanitizeFrontendContent,
  saveFrontendContent,
} from "../../../lib/frontend-content-store";
import { recordSecurityEvent } from "../../../lib/security-audit";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rateLimited = await enforcePublicRateLimit(request, "content");
  if (rateLimited) return rateLimited;

  try {
    const content = await getFrontendContent();
    return NextResponse.json({ content });
  } catch {
    return NextResponse.json(
      { error: "Failed to load frontend content." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "content",
      metadata: { method: "PUT" },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "content",
      metadata: { method: "PUT" },
    });
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const parsed = await parseJsonBodySafely(request);
  if (!parsed.ok) return parsed.response;

  const sanitized = sanitizeFrontendContent(parsed.data);
  if (!sanitized) {
    return NextResponse.json(
      { error: "Invalid frontend content structure." },
      { status: 400 }
    );
  }

  try {
    const saved = await saveFrontendContent(sanitized);
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/work");
    revalidatePath("/ventures");
    revalidatePath("/expertise");
    revalidatePath("/insights");
    revalidatePath("/contact");
    await recordSecurityEvent({
      eventType: "content_updated",
      outcome: "success",
      actor: "admin",
      request,
      targetType: "content",
      targetId: "frontend-content",
    });
    return NextResponse.json({ content: saved });
  } catch {
    return NextResponse.json(
      { error: "Failed to save frontend content." },
      { status: 500 }
    );
  }
}
