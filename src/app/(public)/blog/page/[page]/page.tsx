import { redirect } from "next/navigation";
import { PER_PAGE, listPublicPosts } from "@/lib/blog-content";

export const dynamic = "force-dynamic";

/** `/blog/page/2/` → same list with page query (keeps guide URL shape). */
export default async function BlogPagedIndex({ params }: { params: Promise<{ page: string }> }) {
  const { page: raw } = await params;
  const n = Math.max(1, Number(raw) || 1);
  const totalPages = Math.max(1, Math.ceil(listPublicPosts().length / PER_PAGE));
  const page = Math.min(n, totalPages);
  if (page <= 1) redirect("/blog");
  redirect(`/blog?page=${page}`);
}
