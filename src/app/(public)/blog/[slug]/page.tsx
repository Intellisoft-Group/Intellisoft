import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absUrl } from "@/lib/content";
import { decodeHtmlEntities, injectTocAndAnchors, purifyBlogHtml, stripInlineFaqSection } from "@/lib/blog";
import {
  formatPublishedDate,
  getBlogPost,
  isPubliclyVisible,
  relatedInCategory,
} from "@/lib/blog-content";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post || !isPubliclyVisible(post)) {
    if (post?.status === "draft") {
      return { title: "Draft | Intellisoft", robots: { index: false, follow: false } };
    }
    return { title: "Post Not Found | Intellisoft" };
  }
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || undefined,
    alternates: { canonical: absUrl(`blog/${post.slug}/`) },
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt || undefined,
      url: absUrl(`blog/${post.slug}/`),
      type: "article",
      images: post.ogImage
        ? [{ url: post.ogImage, width: 1200, height: 630, alt: post.title }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt || undefined,
      images: post.ogImage ? [post.ogImage] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post || !isPubliclyVisible(post)) notFound();

  const clean = purifyBlogHtml(post.bodyHtml);
  const { html: anchored } = injectTocAndAnchors(clean);
  const faqs = (post.faqs || []).map((f) => ({
    question: decodeHtmlEntities(f.question),
    answer: decodeHtmlEntities(f.answer),
  }));
  const html = faqs.length ? stripInlineFaqSection(anchored) : anchored;
  const canonical = absUrl(`blog/${post.slug}/`);
  const related = relatedInCategory(post.slug, post.categorySlug, 4);

  const blogPosting = {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription || post.excerpt || "",
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: { "@type": "Organization", name: post.author || "Intellisoft Team" },
    publisher: { "@id": "https://www.intellisoft.in/#organization" },
    mainEntityOfPage: canonical,
    image: post.ogImage,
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(node) }}
        />
      ))}
      <div className="container blog-layout">
        <div className="blog-layout-main">
          <p className="blog-post-category">
            <Link href={`/blog/category/${post.categorySlug}`}>{post.category}</Link>
          </p>
          <h1>{post.title}</h1>
          <div className="blog-post-meta">
            <span>
              By <strong>{post.author}</strong>
            </span>
            <time dateTime={post.publishedAt}>
              Published: <strong>{formatPublishedDate(post.publishedAt)}</strong>
            </time>
            {post.readingTimeMin ? (
              <span>
                <strong>{post.readingTimeMin} min</strong> read
              </span>
            ) : null}
          </div>

          {post.featuredHtml ? (
            <div className="blog-post-cover" dangerouslySetInnerHTML={{ __html: post.featuredHtml }} />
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
              <h2>Discuss your project</h2>
              <p>
                Intellisoft helps with websites, custom software, mobile apps, cloud systems, and IT
                support. Tell us what you need, and we will reply with clear next steps and timeline
                guidance.
              </p>
              <Link className="btn btn-primary" href="/enquiry">
                Send an enquiry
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
