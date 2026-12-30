import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getDb, schema } from "@/db";
import { canAccessInquiries, getSessionUser } from "@/lib/auth";
import { inquiryStatusClass, inquiryStatusLabel } from "@/lib/workspace-labels";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["contact", "quote", "campaign"]);

export default async function InquiriesListPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/workspace/login");
  if (!canAccessInquiries(user)) redirect("/workspace");
  const { type } = await params;
  if (!ALLOWED.has(type)) notFound();
  const typed = type as "contact" | "quote" | "campaign";
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const statusFilter = (sp.status || "").trim();

  const db = getDb();
  let rows: (typeof schema.workspaceInquiries.$inferSelect)[] = [];
  if (db) {
    const filters = [eq(schema.workspaceInquiries.inquiryType, typed)];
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
    rows = await db
      .select()
      .from(schema.workspaceInquiries)
      .where(and(...filters))
      .orderBy(desc(schema.workspaceInquiries.createdAt))
      .limit(500);
  }

  const title =
    typed === "quote" ? "Enquiries" : typed === "contact" ? "Contacts" : typed === "campaign" ? "Campaign Leads" : "Inquiries";

  const exportHref = (() => {
    const p = new URLSearchParams();
    p.set("type", typed);
    if (q) p.set("q", q);
    if (statusFilter) p.set("status", statusFilter);
    return `/api/workspace/inquiries/export?${p.toString()}`;
  })();

  const emptyLabel =
    typed === "quote" ? "enquiries" : typed === "contact" ? "contacts" : "campaign leads";

  return (
    <WorkspaceShell
      title={title}
      actions={
        <a className="btn btn-secondary" href={exportHref}>
          Export CSV
        </a>
      }
    >
      <form className="ws-toolbar ws-panel" method="get">
        <input name="q" type="search" defaultValue={q} placeholder="Search name, email, phone…" />
        <select name="status" defaultValue={statusFilter}>
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="in_progress">In progress</option>
          <option value="closed">Closed</option>
        </select>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      <div className="ws-panel">
        <div className="ws-panel-head">
          <h2>Results</h2>
          <span className="ws-muted">
            {rows.length} result{rows.length === 1 ? "" : "s"}
          </span>
        </div>
        {rows.length === 0 ? (
          <p className="ws-empty">No matching {emptyLabel}.</p>
        ) : (
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th className="ws-col-actions">Open</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/workspace/inquiry/${r.id}`}>{r.fullName}</Link>
                    </td>
                    <td>{r.email}</td>
                    <td>{r.phone || "—"}</td>
                    <td className="ws-cell-clip">{r.message.slice(0, 100)}</td>
                    <td>
                      <span className={inquiryStatusClass(r.status)}>{inquiryStatusLabel(r.status)}</span>
                    </td>
                    <td className="ws-col-actions">
                      <Link href={`/workspace/inquiry/${r.id}`} className="ws-live-link">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
