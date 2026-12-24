import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getDb, schema } from "@/db";
import { canAccessInquiries, getSessionUser } from "@/lib/auth";
import { inquiryTypeLabel } from "@/lib/workspace-labels";

export const dynamic = "force-dynamic";

async function updateInquiryAction(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user || !canAccessInquiries(user)) redirect("/workspace");
  const db = getDb();
  if (!db) return;
  const id = Number(formData.get("id"));
  const status = String(formData.get("status")) as "new" | "in_progress" | "closed";
  if (!id || !["new", "in_progress", "closed"].includes(status)) return;
  await db
    .update(schema.workspaceInquiries)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.workspaceInquiries.id, id));
  revalidatePath(`/workspace/inquiry/${id}`);
}

async function addNoteAction(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user || !canAccessInquiries(user)) redirect("/workspace");
  const db = getDb();
  if (!db) return;
  const id = Number(formData.get("id"));
  const note = String(formData.get("note") || "").trim();
  if (!id || !note) return;
  await db.insert(schema.workspaceInquiryNotes).values({
    inquiryId: id,
    userId: user.id,
    note,
  });
  revalidatePath(`/workspace/inquiry/${id}`);
}

export default async function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/workspace/login");
  if (!canAccessInquiries(user)) redirect("/workspace");
  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isFinite(id) || id <= 0) notFound();

  const db = getDb();
  if (!db) {
    return (
      <WorkspaceShell title="Inquiry">
        <p className="ws-muted">Database is not configured.</p>
      </WorkspaceShell>
    );
  }

  const [row] = await db.select().from(schema.workspaceInquiries).where(eq(schema.workspaceInquiries.id, id)).limit(1);
  if (!row) notFound();

  const notes = await db
    .select({
      id: schema.workspaceInquiryNotes.id,
      note: schema.workspaceInquiryNotes.note,
      createdAt: schema.workspaceInquiryNotes.createdAt,
      userName: schema.workspaceUsers.name,
    })
    .from(schema.workspaceInquiryNotes)
    .leftJoin(schema.workspaceUsers, eq(schema.workspaceInquiryNotes.userId, schema.workspaceUsers.id))
    .where(eq(schema.workspaceInquiryNotes.inquiryId, id))
    .orderBy(asc(schema.workspaceInquiryNotes.createdAt));

  const typeHref =
    row.inquiryType === "quote"
      ? "/workspace/inquiries/quote"
      : row.inquiryType === "campaign"
        ? "/workspace/inquiries/campaign"
        : "/workspace/inquiries/contact";

  return (
    <WorkspaceShell
      title={row.fullName}
      actions={
        <Link href={typeHref} className="btn btn-secondary">
          Back to list
        </Link>
      }
    >
      <div className="ws-detail-grid">
        <section className="ws-panel">
          <div className="ws-panel-head">
            <h2>Details</h2>
            <span className="ws-muted">#{row.id}</span>
          </div>
          <dl className="ws-detail-dl">
            <dt className="ws-muted">Type</dt>
            <dd>{inquiryTypeLabel(row.inquiryType)}</dd>
            <dt className="ws-muted">Email</dt>
            <dd>
              <a href={`mailto:${row.email}`}>{row.email}</a>
            </dd>
            <dt className="ws-muted">Phone</dt>
            <dd>{row.phone || "—"}</dd>
            <dt className="ws-muted">Company</dt>
            <dd>{row.company || "—"}</dd>
            <dt className="ws-muted">Service</dt>
            <dd>{row.serviceInterest || "—"}</dd>
            <dt className="ws-muted">Budget</dt>
            <dd>{row.budgetRange || "—"}</dd>
            <dt className="ws-muted">Marketing and call consent</dt>
            <dd>{row.marketingConsent == null ? "Not recorded" : row.marketingConsent ? "Yes" : "No"}</dd>
            <dt className="ws-muted">Source</dt>
            <dd>{row.sourcePage || "—"}</dd>
            <dt className="ws-muted">Received</dt>
            <dd>{new Date(row.createdAt).toLocaleString()}</dd>
          </dl>
          <h3 className="ws-detail-subhead">Message</h3>
          <p className="ws-detail-message">{row.message}</p>
        </section>

        <div className="ws-detail-side">
          <section className="ws-panel">
            <div className="ws-panel-head">
              <h2>Status</h2>
            </div>
            <form action={updateInquiryAction} className="ws-actions">
              <input type="hidden" name="id" value={row.id} />
              <select name="status" defaultValue={row.status} className="ws-select">
                <option value="new">New</option>
                <option value="in_progress">In progress</option>
                <option value="closed">Closed</option>
              </select>
              <button type="submit" className="btn btn-primary">
                Update
              </button>
            </form>
          </section>

          <section className="ws-panel">
            <div className="ws-panel-head">
              <h2>Internal notes</h2>
            </div>
            <form action={addNoteAction} className="ws-note-form">
              <input type="hidden" name="id" value={row.id} />
              <textarea
                name="note"
                rows={3}
                required
                placeholder="Add a note for the team…"
                className="ws-textarea"
              />
              <button type="submit" className="btn btn-secondary">
                Add note
              </button>
            </form>
            {notes.length === 0 ? <p className="ws-muted">No notes yet.</p> : null}
            <ul className="ws-note-list">
              {notes.map((n) => (
                <li key={n.id} className="ws-note-item">
                  <div className="ws-muted ws-note-meta">
                    {n.userName || "Team"} · {new Date(n.createdAt).toLocaleString()}
                  </div>
                  <div className="ws-note-body">{n.note}</div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
