import type { Metadata } from "next";
import Link from "next/link";
import { absUrl } from "@/lib/content";
import { BlogPagination } from "@/components/public/BlogPagination";
import { PER_PAGE, cardTeaser, getBlogIndex, listPublicPosts } from "@/lib/blog-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights & Blog | Intellisoft",
  description: "Technology guides, engineering insights, and company updates from Intellisoft.",
  alternates: { canonical: absUrl("blog/") },
};

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().toLowerCase();
  const category = (sp.category || "").trim();
  const page = Math.max(1, Number(sp.page || "1") || 1);
  const idx = getBlogIndex();
  const categories = idx?.categories || [];

  let all = listPublicPosts();
  if (category) all = all.filter((p) => p.categorySlug === category);
  if (q) {
    all = all.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.excerpt || "").toLowerCase().includes(q) ||
        (p.metaDescription || "").toLowerCase().includes(q)
    );
  }

  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const posts = all.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (n > 1) params.set("page", String(n));
    const qs = params.toString();
    return qs ? `/blog?${qs}` : "/blog";
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Insights & Blog</h1>
          <p>Technology guides, engineering insights, and company updates from Intellisoft.</p>
        </div>
      </section>

      <section className="section blog-index">
        <div className="container">
          <form className="blog-toolbar" method="get" action="/blog">
            <div className="blog-search-form">
              <label className="sr-only" htmlFor="blog-q">
                Search articles
              </label>
              <input
                id="blog-q"
                name="q"
                type="search"
                defaultValue={sp.q || ""}
                placeholder="Search articles…"
                className="blog-search"
              />
              <label className="sr-only" htmlFor="blog-category">
                Category
              </label>
              <select id="blog-category" name="category" defaultValue={category} className="blog-select">
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button className="btn btn-primary" type="submit">
                Search
              </button>
            </div>
            <Link className="blog-rss-link" href="/blog/feed.xml">
              RSS Feed
            </Link>
          </form>

          {posts.length === 0 ? (
            <p className="blog-empty">No articles match your filters.</p>
          ) : (
            <div className="blog-grid">
              {posts.map((post) => (
                <article className="blog-card" key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className={`blog-card-media${post.cardImage?.jpg || post.cardImage?.webp ? "" : " blog-card-media-empty"}`}
                    style={
                      post.cardImage?.jpg
                        ? { backgroundImage: `url('${post.cardImage.jpg}')` }
                        : undefined
                    }
                    aria-label={post.title}
                  />
                  <div className="blog-card-body">
                    <div className="blog-card-meta">
                      {post.category ? <span>{post.category}</span> : null}
                    </div>
                    <h2>
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h2>
                    <p>{cardTeaser(post.metaDescription || post.excerpt)}</p>
                    <Link className="blog-card-link" href={`/blog/${post.slug}`}>
                      Read article →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          <BlogPagination current={safePage} total={totalPages} hrefForPage={pageHref} />
        </div>
      </section>
    </>
  );
}
