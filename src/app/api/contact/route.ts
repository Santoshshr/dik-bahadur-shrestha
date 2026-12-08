import { NextRequest, NextResponse } from "next/server";
import { PROFILE } from "../../../data/portfolio";
import { getClientIp, parseJsonBodySafely } from "../../../lib/api-security";
import { checkAtomicRateLimit } from "../../../lib/db/repositories/rate-limit";
import { recordSecurityEvent } from "../../../lib/security-audit";

export const runtime = "nodejs";

const RATE_WINDOW_SECONDS = 15 * 60;
const RATE_MAX = 5;
const MAX_CONTACT_BODY_BYTES = 16 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  const limit = await checkAtomicRateLimit(
    `contact:${ip}`,
    RATE_MAX,
    RATE_WINDOW_SECONDS
  );
  if (!limit.allowed) {
    await recordSecurityEvent({
      eventType: "contact_rate_limited",
      outcome: "blocked",
      request,
      clientIp: ip,
      targetType: "contact",
    });
    return NextResponse.json(
      { error: "Too many messages sent recently. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? RATE_WINDOW_SECONDS),
        },
      }
    );
  }

  const parsed = await parseJsonBodySafely(request, MAX_CONTACT_BODY_BYTES);
  if (!parsed.ok) return parsed.response;

  if (!parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
  const body = parsed.data as Record<string, unknown>;

  // Honeypot spam check: silently succeed without forwarding
  if (typeof body.companyWebsite === "string" && body.companyWebsite.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      message: "Thank you for reaching out.",
    });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || name.length < 2 || name.length > 120) {
    return NextResponse.json(
      { error: "Please provide your name (2–120 characters)." },
      { status: 400 }
    );
  }

  if (!EMAIL_RE.test(email) || email.length > 180) {
    return NextResponse.json(
      { error: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  if (!subject || subject.length < 2 || subject.length > 200) {
    return NextResponse.json(
      { error: "Please provide a subject (2–200 characters)." },
      { status: 400 }
    );
  }

  if (!message || message.length < 10 || message.length > 4000) {
    return NextResponse.json(
      { error: "Please enter a message (10–4000 characters)." },
      { status: 400 }
    );
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL || PROFILE.email;
  const fromEmail =
    process.env.CONTACT_FROM_EMAIL || "Portfolio Contact <onboarding@resend.dev>";

  if (!resendApiKey) {
    return NextResponse.json(
      {
        error: `Email delivery is not configured yet on this server. Please email ${PROFILE.email} directly.`,
      },
      { status: 503 }
    );
  }

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[Portfolio] ${subject}`,
        text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`,
      }),
    });

    if (!resendRes.ok) {
      return NextResponse.json(
        {
          error: `Unable to deliver message at the moment. Please email ${PROFILE.email} directly.`,
        },
        { status: 502 }
      );
    }

    await recordSecurityEvent({
      eventType: "contact_submitted",
      outcome: "success",
      request,
      clientIp: ip,
      targetType: "contact",
    });

    return NextResponse.json({
      ok: true,
      message: "Thank you for your message. I will respond as soon as possible.",
    });
  } catch {
    return NextResponse.json(
      {
        error: `Unable to deliver message at the moment. Please email ${PROFILE.email} directly.`,
      },
      { status: 502 }
    );
  }
}

