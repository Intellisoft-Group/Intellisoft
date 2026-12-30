import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogPagination } from "@/components/public/BlogPagination";
import { absUrl } from "@/lib/content";
import { TEAM_AUTHOR_SLUG, clipPublicText, getBlogAuthor, writerPublicPath } from "@/lib/blog-authors";
import { PER_PAGE, listPublicPostsByAuthor } from "@/lib/blog-content";
import { existingMediaUrl } from "@/lib/public-media-server";
import { publicShareMetadata } from "@/lib/public-metadata";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

function writerPageTitle(name: string): string {
  const branded = `${name} | Intellisoft`;
  if (branded.length <= 60) return branded;
  if (name.length <= 60) return name;
  return clipPublicText(name, 60);
}

function writerDescription(name: string, title: string, bio: string): string {
  if (bio) return clipPublicText(bio, 155);
  const fallback = title
    ? `${name}, ${title}, writes for Intellisoft on software, platforms and technology operations.`
    : `${name} writes for Intellisoft on software, platforms and technology operations.`;
  return clipPublicText(fallback, 155);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const writer = getBlogAuthor(slug);
  if (!writer) return { title: "Writer | Intellisoft", robots: { index: false, follow: false } };
  return publicShareMetadata({
    title: writerPageTitle(writer.name),
    description: writerDescription(writer.name, writer.title, writer.bio),
    url: absUrl(writerPublicPath(writer.slug).replace(/^\//, "")),
  });
}

export default async function BlogWriterPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const writer = getBlogAuthor(slug);
  if (!writer) notFound();

  const allPosts = listPublicPostsByAuthor(writer.slug);
  const totalPages = Math.max(1, Math.ceil(allPosts.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number(sp.page || "1") || 1), totalPages);
  const posts = allPosts.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const photo = existingMediaUrl(writer.photo);
  const heroLead = writer.title || (writer.slug === TEAM_AUTHOR_SLUG ? "Editorial team" : "Writer");
  const articleLabel = allPosts.length === 1 ? "1 published article" : `${allPosts.length} published articles`;
  const pageHref = (n: number) => (n <= 1 ? writerPublicPath(writer.slug) : `${writerPublicPath(writer.slug)}?page=${n}`);

  return (
    <>
      <section className="page-hero blog-writer-hero">
        <div className="container">
          <div className="blog-writer-profile">
            <div className={`blog-writer-photo${photo ? " has-photo" : " is-logo"}`}>
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt={writer.name} width={112} height={112} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/assets/images/logo-icon.png" alt="" width={112} height={112} />
              )}
            </div>
            <div className="blog-writer-copy">
              <h1>{writer.name}</h1>
              <p className="blog-writer-role">{heroLead}</p>
              {writer.bio ? <p className="blog-writer-bio">{writer.bio}</p> : null}
              <p className="blog-writer-meta">{articleLabel}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section blog-writer-page">
        <div className="container">
          <div className="blog-writer-articles">
            <div className="blog-writer-articles-head">
              <h2>Published articles</h2>
              <Link href="/blog">View all articles</Link>
            </div>
            {posts.length === 0 ? (
              <p className="blog-empty">No published articles yet.</p>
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
                      <h2>
                        <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                      </h2>
                      <Link className="blog-card-link" href={`/blog/${post.slug}`}>
                        Read article →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <BlogPagination current={page} total={totalPages} hrefForPage={pageHref} />
          </div>
        </div>
      </section>
    </>
  );
}
