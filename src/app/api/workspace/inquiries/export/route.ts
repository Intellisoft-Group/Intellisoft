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

  let rows: (typeof schema.workspaceInquiries.$inferSelect)[] = [];
  try {
    rows = await db
      .select()
      .from(schema.workspaceInquiries)
      .where(and(...filters))
      .orderBy(desc(schema.workspaceInquiries.createdAt))
      .limit(2000);
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to export inquiries." }, { status: 500 });
  }

  const header = [
    "id",
    "type",
    "status",
    "fullName",
    "email",
    "phone",
    "company",
    "serviceInterest",
    "budgetRange",
    "message",
    "marketingConsent",
    "sourcePage",
    "createdAt",
  ];
  const escape = (v: unknown) => {
    let value = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(value)) value = `'${value}`;
    return `"${value.replace(/"/g, '""')}"`;
  };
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
        r.serviceInterest,
        r.budgetRange,
        r.message,
        r.marketingConsent == null ? "" : r.marketingConsent ? "Yes" : "No",
        r.sourcePage,
        r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt ?? ""),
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
