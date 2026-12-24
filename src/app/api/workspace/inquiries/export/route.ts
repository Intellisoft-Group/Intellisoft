import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canAccessInquiries, getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canAccessInquiries(user)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
  }

  const db = getDb();
  if (!db) return NextResponse.json({ ok: false, error: "No database" }, { status: 503 });

  const type = req.nextUrl.searchParams.get("type") || "";
  if (!["contact", "quote", "campaign"].includes(type)) {
    return NextResponse.json({ ok: false, error: "Invalid type" }, { status: 400 });
  }
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const statusFilter = (req.nextUrl.searchParams.get("status") || "").trim();

  const filters = [eq(schema.workspaceInquiries.inquiryType, type as "contact" | "quote" | "campaign")];
  if (statusFilter && ["new", "in_progress", "closed"].includes(statusFilter)) {
    filters.push(eq(schema.workspaceInquiries.status, statusFilter as "new" | "in_progress" | "closed"));
  }
  if (q) {
    const like = `%${q}%`;
    filters.push(
      or(
        ilike(schema.workspaceInquiries.fullName, like),
        ilike(schema.workspaceInquiries.email, like),
        ilike(schema.workspaceInquiries.phone, like),
        ilike(schema.workspaceInquiries.message, like),
        ilike(schema.workspaceInquiries.company, like)
      )!
    );
  }

  const rows = await db
    .select()
    .from(schema.workspaceInquiries)
    .where(and(...filters))
    .orderBy(desc(schema.workspaceInquiries.createdAt))
    .limit(2000);

  const header = [
    "id",
    "type",
    "status",
    "fullName",
    "email",
    "phone",
    "company",
    "subject",
    "serviceInterest",
    "budgetRange",
    "message",
    "sourcePage",
    "createdAt",
  ];
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.inquiryType,
        r.status,
        r.fullName,
        r.email,
        r.phone,
        r.company,
        r.subject,
        r.serviceInterest,
        r.budgetRange,
        r.message,
        r.sourcePage,
        r.createdAt.toISOString(),
      ]
        .map(escape)
        .join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inquiries-${type}.csv"`,
    },
  });
}
