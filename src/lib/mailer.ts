import nodemailer from "nodemailer";
import { getSetting } from "@/lib/workspace-settings";

export interface InquiryNotificationPayload {
  id: number;
  inquiryType: string;
  fullName: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  serviceInterest?: string | null;
  budgetRange?: string | null;
  message: string;
  marketingConsent?: boolean | null;
}

function createTransport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
}

export async function sendInquiryNotification(payload: InquiryNotificationPayload): Promise<void> {
  const transporter = createTransport();
  const settingTo = (await getSetting("company_notify_email")).trim();
  const to = settingTo || process.env.NOTIFY_TO || "";
  if (!transporter || !to) return;

  const subject = `[Intellisoft] New ${payload.inquiryType} inquiry from ${payload.fullName}`;
  const text = [
    `ID: #${payload.id}`,
    `Type: ${payload.inquiryType}`,
    `Name: ${payload.fullName}`,
    `Email: ${payload.email}`,
    payload.phone ? `Phone: ${payload.phone}` : null,
    payload.company ? `Company: ${payload.company}` : null,
    payload.serviceInterest ? `Service: ${payload.serviceInterest}` : null,
    payload.budgetRange ? `Budget: ${payload.budgetRange}` : null,
    `Marketing and call consent: ${payload.marketingConsent ? "Yes" : "No"}`,
    "",
    payload.message,
  ]
    .filter(Boolean)
    .join("\n");

  await transporter.sendMail({
    from: process.env.NOTIFY_FROM || "noreply@intellisoft.in",
    to,
    subject,
    text,
  });
}

export async function sendInquiryAutoReply(toEmail: string, fullName: string): Promise<void> {
  const body = (await getSetting("enquiry_auto_reply")).trim();
  if (!body || !toEmail) return;
  const transporter = createTransport();
  if (!transporter) return;

  const greeting = fullName ? `Hi ${fullName},\n\n` : "Hi,\n\n";
  await transporter.sendMail({
    from: process.env.NOTIFY_FROM || "noreply@intellisoft.in",
    to: toEmail,
    subject: "We received your message — Intellisoft",
    text: `${greeting}${body}\n\n— Intellisoft`,
  });
}
