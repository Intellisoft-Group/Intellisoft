import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { verifyPublicCsrfToken } from "@/lib/auth";
import { verifyMathCaptcha } from "@/lib/math-captcha";
import { isRateLimited } from "@/lib/rate-limit";
import { sendInquiryAutoReply, sendInquiryNotification } from "@/lib/mailer";

const inquirySchema = z.object({
  inquiry_type: z.enum(["contact", "quote", "campaign"]).default("contact"),
  full_name: z.string().trim().min(1, "Name is required").max(160),
  email: z.string().trim().email("Valid email is required").max(190),
  phone: z.string().trim().max(60).optional().default(""),
  company: z.string().trim().max(160).optional().default(""),
  service_interest: z.string().trim().max(160).optional().default(""),
  budget_range: z.string().trim().max(80).optional().default(""),
  message: z.string().trim().min(1, "Message is required").max(10000),
  marketing_consent: z.boolean().optional().default(false),
  source_page: z.string().trim().max(255).optional().default(""),
  city: z.string().trim().max(160).optional().default(""),
  page_url: z.string().trim().max(255).optional().default(""),
  utm_source: z.string().trim().max(120).optional().default(""),
  utm_medium: z.string().trim().max(120).optional().default(""),
  utm_campaign: z.string().trim().max(160).optional().default(""),
  utm_content: z.string().trim().max(160).optional().default(""),
  utm_term: z.string().trim().max(160).optional().default(""),
  website: z.string().optional().default(""),
  hp_company: z.string().optional().default(""),
  _csrf: z.string().optional().default(""),
  captcha_token: z.string().min(1, "Security check is required"),
  captcha_answer: z.union([z.string(), z.number()]),
});

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1").slice(0, 45);
  if (isRateLimited(`inquiry:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Too many submissions. Please try again later." }, { status: 429 });
  }

  let rawBody: Record<string, unknown>;
  try {
    rawBody = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Honeypot
  const honeypot = [rawBody.hp_company, rawBody.website].find((value) => typeof value === "string" && value.trim());
  if (honeypot) {
    return NextResponse.json({ ok: true, id: 0 });
  }

  const csrfToken = String(rawBody._csrf || req.headers.get("x-csrf-token") || "");
  if (!verifyPublicCsrfToken(csrfToken)) {
    return NextResponse.json({ ok: false, error: "Invalid security token. Please refresh and try again." }, { status: 419 });
  }

  const captchaToken = String(rawBody.captcha_token || "");
  const captchaAnswer = rawBody.captcha_answer ?? "";
  if (!verifyMathCaptcha(captchaToken, captchaAnswer as string | number)) {
    return NextResponse.json(
      { ok: false, error: "Incorrect or expired security check. Please try again." },
      { status: 422 }
    );
  }

  const parsed = inquirySchema.safeParse({
    ...rawBody,
    full_name: rawBody.full_name ?? rawBody.name,
    service_interest: rawBody.service_interest ?? rawBody.service,
    budget_range: rawBody.budget_range ?? rawBody.budget,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Validation failed." },
      { status: 422 }
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: "Database is not configured." }, { status: 503 });
  }

  try {
    const d = parsed.data;
    const locationBits = [
      d.city ? `City: ${d.city}` : "",
      d.page_url ? `Page: ${d.page_url}` : "",
      d.utm_source ? `UTM source: ${d.utm_source}` : "",
      d.utm_medium ? `UTM medium: ${d.utm_medium}` : "",
      d.utm_campaign ? `UTM campaign: ${d.utm_campaign}` : "",
      d.utm_content ? `UTM content: ${d.utm_content}` : "",
      d.utm_term ? `UTM term: ${d.utm_term}` : "",
    ].filter(Boolean);
    const storedMessage = locationBits.length ? `${d.message}\n\n${locationBits.join("\n")}` : d.message;
    const [inserted] = await db
      .insert(schema.workspaceInquiries)
      .values({
        inquiryType: d.inquiry_type,
        status: "new",
        fullName: d.full_name,
        email: d.email,
        phone: d.phone || null,
        company: d.company || null,
        serviceInterest: d.service_interest || null,
        budgetRange: d.budget_range || null,
        message: storedMessage,
        marketingConsent: d.marketing_consent,
        sourcePage: (d.page_url || d.source_page || req.headers.get("referer") || "").slice(0, 255) || null,
        ipAddress: ip,
        userAgent: (req.headers.get("user-agent") || "").slice(0, 255),
      })
      .returning({ id: schema.workspaceInquiries.id });

    sendInquiryNotification({
      id: inserted.id,
      inquiryType: d.inquiry_type,
      fullName: d.full_name,
      email: d.email,
      phone: d.phone,
      company: d.company,
      serviceInterest: d.service_interest,
      budgetRange: d.budget_range,
      message: storedMessage,
      marketingConsent: d.marketing_consent,
    }).catch(() => {});

    sendInquiryAutoReply(d.email, d.full_name).catch(() => {});

    return NextResponse.json({
      ok: true,
      id: inserted.id,
      inquiry_type: d.inquiry_type,
      message: "Inquiry submitted successfully.",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to save inquiry. Please try again." }, { status: 500 });
  }
}
