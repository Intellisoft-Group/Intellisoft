import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getDb, schema } from "@/db";
import { canAccessInquiries, canManageContent, canWriteBlog, getSessionUser } from "@/lib/auth";
import { getContent } from "@/lib/content";
import { importFileBlogPostsIntoWorkspace } from "@/lib/workspace-blog-import";
import { getSetting } from "@/lib/workspace-settings";
import { inquiryStatusClass, inquiryStatusLabel } from "@/lib/workspace-labels";

export const dynamic = "force-dynamic";

export default async function WorkspaceDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/workspace/login");

  const showPipeline = canAccessInquiries(user);
  const showCms = canManageContent(user);
  const showBlog = canWriteBlog(user);

  let inquiryTotal = 0;
  let blogTotal = 0;
  let recent: {
    id: number;
    fullName: string;
    email: string;
    status: string;
    createdAt: Date;
  }[] = [];

  const db = getDb();
  if (db) {
    try {
      if (showPipeline) {
        const [inqCount] = await db
          .select({ c: sql<number>`count(*)::int` })
          .from(schema.workspaceInquiries)
          .where(eq(schema.workspaceInquiries.inquiryType, "quote"));
        inquiryTotal = inqCount?.c || 0;
        recent = await db
          .select({
            id: schema.workspaceInquiries.id,
            fullName: schema.workspaceInquiries.fullName,
            email: schema.workspaceInquiries.email,
            status: schema.workspaceInquiries.status,
            createdAt: schema.workspaceInquiries.createdAt,
          })
          .from(schema.workspaceInquiries)
          .where(eq(schema.workspaceInquiries.inquiryType, "quote"))
          .orderBy(desc(schema.workspaceInquiries.createdAt))
          .limit(8);
      }
      if (showBlog) {
        await importFileBlogPostsIntoWorkspace();
        const [bCount] = await db.select({ c: sql<number>`count(*)::int` }).from(schema.workspaceBlogPosts);
        blogTotal = bCount?.c || 0;
      }
    } catch {
      // DB offline
    }
  }

  const banner = await getSetting("workspace_banner");

  type Stat = { label: string; value: number; href: string };
  const stats: Stat[] = [];

  if (showPipeline) {
    stats.push({ label: "Enquiries", value: inquiryTotal, href: "/workspace/inquiries/quote" });
  }

  if (showBlog) {
    stats.push({ label: "Blog Posts", value: blogTotal, href: "/workspace/blog" });
  }

  if (showCms) {
    const [projects, industries, testimonials, leadership, team, careers] = await Promise.all([
      getContent<{ projects?: unknown[] }>("projects"),
      getContent<{ industries?: unknown[] }>("industries"),
      getContent<{ testimonials?: unknown[] }>("testimonials"),
      getContent<{ leaders?: unknown[] }>("leadership"),
      getContent<{ members?: unknown[] }>("team"),
      getContent<{ openings?: unknown[] }>("careers"),
    ]);
    stats.push(
      { label: "Projects", value: (projects.projects || []).length, href: "/workspace/content/projects" },
      { label: "Industries", value: (industries.industries || []).length, href: "/workspace/content/industries" },
      { label: "Testimonials", value: (testimonials.testimonials || []).length, href: "/workspace/content/testimonials" },
      { label: "Leadership", value: (leadership.leaders || []).length, href: "/workspace/content/leadership" },
      { label: "Team", value: (team.members || []).length, href: "/workspace/content/team" },
      { label: "Careers", value: (careers.openings || []).length, href: "/workspace/content/careers" }
    );
  }

  const actions = (
    <>
      {showPipeline ? (
        <Link href="/workspace/inquiries/quote" className="btn btn-primary">
          View Enquiries
        </Link>
      ) : null}
      {showBlog ? (
        <Link href="/workspace/blog/edit" className="btn btn-secondary">
          New Blog Post
        </Link>
      ) : null}
      {showCms ? (
        <Link href="/workspace/content/projects" className="btn btn-secondary">
          Edit Projects
        </Link>
      ) : null}
    </>
  );

  return (
    <WorkspaceShell title="Overview" actions={actions}>
      {banner ? <div className="ws-alert ws-alert-info">{banner}</div> : null}

      {stats.length > 0 ? (
        <div className="ws-stat-grid">
          {stats.map((card) => (
            <Link key={card.label} href={card.href} className="ws-stat">
              <div className="ws-stat-label">{card.label}</div>
              <div className="ws-stat-value">{card.value}</div>
            </Link>
          ))}
        </div>
      ) : null}

      {showPipeline ? (
        <section className="ws-panel">
          <div className="ws-panel-head">
            <h2>Recent Enquiries</h2>
            <Link href="/workspace/inquiries/quote" className="ws-live-link">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="ws-empty">No enquiries yet.</p>
          ) : (
            <div className="ws-table-wrap">
              <table className="ws-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/workspace/inquiry/${r.id}`}>{r.fullName}</Link>
                      </td>
                      <td>{r.email}</td>
                      <td>
                        <span className={inquiryStatusClass(r.status)}>{inquiryStatusLabel(r.status)}</span>
                      </td>
                      <td>{new Date(r.createdAt).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : showCms || showBlog ? (
        <section className="ws-panel">
          <p className="ws-empty">
            Use the sidebar to manage blog posts
            {showCms ? " and website content" : ""}. Inquiry pipeline access is not included for your role.
          </p>
        </section>
      ) : null}
    </WorkspaceShell>
  );
}
