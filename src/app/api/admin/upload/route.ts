import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated, isSameOriginRequest } from "../../../../lib/admin-auth";
import { parseJsonBodySafely } from "../../../../lib/api-security";
import { deleteMediaSafely, uploadMediaImage } from "../../../../lib/media-service";
import { recordSecurityEvent } from "../../../../lib/security-audit";

export const runtime = "nodejs";

const MAX_DELETE_MEDIA_BODY_BYTES = 4 * 1024;

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "media",
      metadata: { method: request.method },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "media",
      metadata: { method: request.method },
    });
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  const result = await uploadMediaImage({
    file,
    folder: formData.get("folder"),
  });

  if (result.error || !result.url) {
    return NextResponse.json(
      { error: result.error || "Upload failed." },
      { status: result.status || 400 }
    );
  }

  await recordSecurityEvent({
    eventType: "media_uploaded",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "media",
    targetId: result.objectKey || result.url,
    metadata: { storage: result.storage || "local" },
  });

  return NextResponse.json(
    { url: result.url, objectKey: result.objectKey, storage: result.storage },
    { status: 201 }
  );
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    await recordSecurityEvent({
      eventType: "admin_access_denied",
      outcome: "blocked",
      request,
      targetType: "media",
      metadata: { method: request.method },
    });
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isSameOriginRequest(request)) {
    await recordSecurityEvent({
      eventType: "admin_csrf_blocked",
      outcome: "blocked",
      request,
      targetType: "media",
      metadata: { method: request.method },
    });
    return NextResponse.json({ error: "Forbidden cross-origin request." }, { status: 403 });
  }

  const parsed = await parseJsonBodySafely(request, MAX_DELETE_MEDIA_BODY_BYTES);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const url =
    typeof body === "object" && body !== null && "url" in body && typeof body.url === "string"
      ? body.url.trim()
      : "";

  const result = await deleteMediaSafely({ url });
  if (!result.deleted) {
    const status =
      result.reason === "referenced" ? 409 : result.reason === "invalid" ? 400 : 500;
    return NextResponse.json(
      { error: result.error || "Unable to delete media.", referenceCount: result.referenceCount },
      { status }
    );
  }

  await recordSecurityEvent({
    eventType: "media_deleted",
    outcome: "success",
    actor: "admin",
    request,
    targetType: "media",
    targetId: url,
  });

  return NextResponse.json({ ok: true });
}
