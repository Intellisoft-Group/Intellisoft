import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absUrl } from "@/lib/content";
import { decodeHtmlEntities, injectTocAndAnchors, purifyBlogHtml, stripInlineFaqSection, stripLeadingH1 } from "@/lib/blog";
import { jsonLd } from "@/lib/json-ld";
import { TEAM_AUTHOR_NAME, TEAM_AUTHOR_SLUG, publicAuthorSlug, writerPublicPath } from "@/lib/blog-authors";
import {
  formatPublishedDate,
  getBlogPost,
  isPubliclyVisible,
  relatedInCategory,
} from "@/lib/blog-content";
import { existingMediaUrl } from "@/lib/public-media-server";
import { blogShareImage, publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post || !isPubliclyVisible(post)) {
    if (post?.status === "draft") {
      return { title: "Draft | Intellisoft", robots: { index: false, follow: false } };
    }
    return { title: "Post Not Found | Intellisoft", robots: { index: false, follow: false } };
  }
  const title = post.metaTitle || `${post.title} | Intellisoft`;
  const description = post.metaDescription || post.excerpt || undefined;
  return publicShareMetadata({
    title,
    description,
    url: absUrl(`blog/${post.slug}/`),
    image: blogShareImage(post),
    imageAlt: post.title,
    type: "article",
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post || !isPubliclyVisible(post)) notFound();

  const clean = stripLeadingH1(purifyBlogHtml(post.bodyHtml));
  const { html: anchored } = injectTocAndAnchors(clean);
  const faqs = (post.faqs || []).map((f) => ({
    question: decodeHtmlEntities(f.question),
    answer: decodeHtmlEntities(f.answer),
  }));
  const html = faqs.length ? stripInlineFaqSection(anchored) : anchored;
  const canonical = absUrl(`blog/${post.slug}/`);
  const related = relatedInCategory(post.slug, post.categorySlug, 4);
  const authorSlug = publicAuthorSlug(post);
  const authorPhoto = existingMediaUrl(post.authorPhoto);
  const authorHref = authorSlug ? writerPublicPath(authorSlug) : "";
  const authorName = post.author || TEAM_AUTHOR_NAME;

  const blogPosting = {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription || post.excerpt || "",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author:
      authorSlug && authorSlug !== TEAM_AUTHOR_SLUG
        ? { "@type": "Person", name: authorName, url: absUrl(writerPublicPath(authorSlug).replace(/^\//, "")) }
        : { "@type": "Organization", name: authorName, url: absUrl(writerPublicPath(TEAM_AUTHOR_SLUG).replace(/^\//, "")) },
    publisher: { "@id": "https://www.intellisoft.in/#organization" },
    mainEntityOfPage: canonical,
    image: blogShareImage(post),
  };

  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absUrl("") },
      { "@type": "ListItem", position: 2, name: "Blog", item: absUrl("blog/") },
      {
        "@type": "ListItem",
        position: 3,
        name: post.category,
        item: absUrl(`blog/category/${post.categorySlug}/`),
      },
      { "@type": "ListItem", position: 4, name: post.title, item: canonical },
    ],
  };

  const graph: Record<string, unknown>[] = [
    { "@context": "https://schema.org", ...blogPosting },
    { "@context": "https://schema.org", ...breadcrumb },
  ];

  if (faqs.length) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  return (
    <article className="section blog-post" data-page="blog-post">
      {graph.map((node, i) => (
        <script
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(node) }}
        />
      ))}
      <div className="container blog-layout">
        <div className="blog-layout-main">
          <p className="blog-post-category">
            <Link href={`/blog/category/${post.categorySlug}`}>{post.category}</Link>
          </p>
          <h1>{post.title}</h1>
          <div className="blog-post-meta">
            {authorHref ? (
              <Link href={authorHref} className="blog-post-author">
                <span className={`blog-post-author-icon${authorPhoto ? " has-photo" : ""}`} aria-hidden="true">
                  {authorPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={authorPhoto} alt="" width={36} height={36} />
                  ) : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" focusable="false">
                      <circle cx="12" cy="8.2" r="3.2" fill="currentColor" />
                      <path
                        d="M5.4 18.6c.7-3.1 3.3-4.8 6.6-4.8s5.9 1.7 6.6 4.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
                <strong>{authorName}</strong>
              </Link>
            ) : (
              <span className="blog-post-author">
                <span className={`blog-post-author-icon${authorPhoto ? " has-photo" : ""}`} aria-hidden="true">
                  {authorPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={authorPhoto} alt="" width={36} height={36} />
                  ) : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" focusable="false">
                      <circle cx="12" cy="8.2" r="3.2" fill="currentColor" />
                      <path
                        d="M5.4 18.6c.7-3.1 3.3-4.8 6.6-4.8s5.9 1.7 6.6 4.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
                <strong>{authorName}</strong>
              </span>
            )}
            <time className="blog-post-date" dateTime={post.publishedAt}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true" focusable="false">
                <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.7" />
                <path d="M8 3.5v3.2M16 3.5v3.2M3.5 10h17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <span className="sr-only">Published </span>
              <strong>{formatPublishedDate(post.publishedAt)}</strong>
            </time>
          </div>

          {post.featuredHtml ? (
            <div className="blog-post-cover" dangerouslySetInnerHTML={{ __html: purifyBlogHtml(post.featuredHtml) }} />
          ) : null}

          <div className="blog-content" dangerouslySetInnerHTML={{ __html: html }} />

          {faqs.length ? (
            <section className="blog-faq" aria-labelledby="blog-faq-heading">
              <h2 id="blog-faq-heading">Frequently asked questions</h2>
              <ol className="blog-faq-list">
                {faqs.map((f) => (
                  <li key={f.question}>
                    <h3 className="blog-faq-q">{f.question}</h3>
                    <p className="blog-faq-a">{f.answer}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside className="blog-layout-sidebar" aria-label="Article sidebar">
          <div className="blog-sidebar-sticky">
            <div className="blog-sidebar-card">
              <p className="blog-sidebar-kicker">Enquiry</p>
              <h2>Plan your next project</h2>
              <p>
                Share your requirements. We will reply with a recommended approach, clear next
                steps, and timeline guidance.
              </p>
              <Link className="btn btn-primary" href="/enquiry">
                Send an Enquiry
              </Link>
            </div>
          </div>
        </aside>

        {related.length ? (
          <section className="blog-related" aria-label="Related articles">
            <h2>Related articles</h2>
            <div className="blog-related-grid">
              {related.map((r) => (
                <article key={r.slug} className="blog-related-card">
                  <Link href={`/blog/${r.slug}`}>
                    {r.cardImage?.jpg || r.cardImage?.webp ? (
                      <picture>
                        {r.cardImage.webp ? <source srcSet={r.cardImage.webp} type="image/webp" /> : null}
                        <img
                          src={r.cardImage.jpg || r.cardImage.webp}
                          alt={r.cardImage.alt || r.title}
                          width={r.cardImage.width || 800}
                          height={r.cardImage.height || 500}
                          loading="lazy"
                          decoding="async"
                        />
                      </picture>
                    ) : (
                      <div className="blog-related-card-media" aria-hidden="true" />
                    )}
                    <h3>{r.title}</h3>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
