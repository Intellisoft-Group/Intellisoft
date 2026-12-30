import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { purifyBlogHtml, stripInlineFaqSection } from "@/lib/blog";
import { normalizeBlogFaqs, readBlogPostFileExtras } from "@/lib/workspace-blog-fields";

export const dynamic = "force-dynamic";

export default async function BlogPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");
  const id = Number((await params).id);
  if (!Number.isFinite(id) || id <= 0) notFound();
  const db = getDb();
  if (!db) notFound();
  const [post] = await db.select().from(schema.workspaceBlogPosts).where(eq(schema.workspaceBlogPosts.id, id)).limit(1);
  if (!post) notFound();

  const fileExtras = readBlogPostFileExtras(post.slug);
  const faqs = normalizeBlogFaqs(post.faqs).length ? normalizeBlogFaqs(post.faqs) : fileExtras.faqs;
  const coverAlt = (post.coverAlt || fileExtras.coverAlt || `Blog cover: ${post.title}`).trim();
  const cleaned = purifyBlogHtml(post.bodyHtml);
  const html = faqs.length ? stripInlineFaqSection(cleaned) : cleaned;

  return (
    <WorkspaceShell title={`Preview: ${post.title}`}>
      <div className="ws-actions" style={{ marginBottom: 16 }}>
        <Link href={`/workspace/blog/edit?id=${post.id}`} className="btn btn-secondary">
          ← Back to editor
        </Link>
        {post.status === "published" ? (
          <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-primary">
            View live ↗
          </Link>
        ) : null}
        <span className={`ws-badge ws-badge-${post.status}`}>{post.status}</span>
      </div>
      <article className="ws-card blog-article" style={{ maxWidth: 720 }}>
        {post.coverPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverPath}
            alt={coverAlt}
            style={{ width: "100%", borderRadius: 10, marginBottom: 16 }}
          />
        ) : null}
        <h1 style={{ marginTop: 0 }}>{post.title}</h1>
        {post.excerpt ? <p className="ws-post-preview-excerpt">{post.excerpt}</p> : null}
        <div className="blog-content" dangerouslySetInnerHTML={{ __html: html }} />
        {faqs.length ? (
          <section className="ws-post-preview-faqs" aria-labelledby="preview-faq-heading">
            <h2 id="preview-faq-heading">Frequently asked questions</h2>
            <ol>
              {faqs.map((faq) => (
                <li key={faq.question}>
                  <h3>{faq.question}</h3>
                  <p>{faq.answer}</p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </article>
    </WorkspaceShell>
  );
}
