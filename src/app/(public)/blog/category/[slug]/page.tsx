import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absUrl } from "@/lib/content";
import { BlogPagination } from "@/components/public/BlogPagination";
import { PER_PAGE, cardTeaser, getBlogIndex, listPublicPostsByCategory } from "@/lib/blog-content";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

function categoryDescription(name: string): string {
  const text = `Intellisoft articles on ${name}, covering technology decisions, delivery practice and operating considerations for organisations.`;
  return text.length <= 160 ? text : `Intellisoft articles on ${name}, covering technology decisions and delivery practice for organisations.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const idx = getBlogIndex();
  const cat = idx?.categories.find((c) => c.slug === slug);
  if (!cat) return { title: "Blog Category | Intellisoft", robots: { index: false, follow: false } };
  return publicShareMetadata({
    title: `${cat.name} | Intellisoft`,
    description: categoryDescription(cat.name),
    url: absUrl(`blog/category/${slug}/`),
  });
}

export default async function BlogCategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const idx = getBlogIndex();
  const cat = idx?.categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const page = Math.max(1, Number(sp.page || "1") || 1);
  const all = listPublicPostsByCategory(slug);
  const totalPages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const posts = all.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>{cat.name}</h1>
          <p>Practical articles on {cat.name.toLowerCase()} from the Intellisoft team.</p>
        </div>
      </section>

      <section className="section blog-index">
        <div className="container">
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

          <BlogPagination
            current={safePage}
            total={totalPages}
            hrefForPage={(n) => (n === 1 ? `/blog/category/${slug}` : `/blog/category/${slug}?page=${n}`)}
          />
        </div>
      </section>
    </>
  );
}
