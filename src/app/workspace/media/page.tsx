import Link from "next/link";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { MediaFolderSelect } from "@/components/workspace/MediaFolderSelect";
import { MediaLibraryGrid } from "@/components/workspace/MediaLibraryGrid";
import { MediaUploadButton } from "@/components/workspace/MediaUploadButton";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import { groupSiteImagesByFolder, listSiteImages } from "@/lib/workspace-media";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

function folderLabel(folder: string) {
  if (folder === "root") return "Root";
  if (folder === "other") return "Other";
  if (folder === "uploads") return "Uploads";
  return folder
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function pageHref(folder: string, page: number) {
  return `/workspace/media?folder=${encodeURIComponent(folder)}&page=${page}`;
}

/** Compact pager: 1 2 3 … 12 13 (ellipsis when many pages). */
function compactPageItems(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const items: (number | "ellipsis")[] = [];
  const pushUnique = (value: number | "ellipsis") => {
    if (items[items.length - 1] === value) return;
    items.push(value);
  };

  pushUnique(1);

  const windowStart = Math.max(2, current - 1);
  const windowEnd = Math.min(total - 1, current + 1);

  if (windowStart > 2) pushUnique("ellipsis");
  for (let n = windowStart; n <= windowEnd; n++) pushUnique(n);
  if (windowEnd < total - 1) pushUnique("ellipsis");

  pushUnique(total);
  return items;
}

export default async function WorkspaceMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; page?: string }>;
}) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");
  const sp = await searchParams;
  const db = getDb();
  const uploads = db
    ? await db
        .select({
          id: schema.workspaceMediaAssets.id,
          relativePath: schema.workspaceMediaAssets.relativePath,
          originalName: schema.workspaceMediaAssets.originalName,
          mimeType: schema.workspaceMediaAssets.mimeType,
          byteSize: schema.workspaceMediaAssets.byteSize,
          createdAt: schema.workspaceMediaAssets.createdAt,
        })
        .from(schema.workspaceMediaAssets)
        .orderBy(desc(schema.workspaceMediaAssets.createdAt))
        .limit(200)
    : [];
  const siteImages = listSiteImages(2000);
  const groups = groupSiteImagesByFolder(siteImages);
  const requested = (sp.folder || "").trim();
  const activeFolder =
    requested === "uploads"
      ? "uploads"
      : groups.some((g) => g.folder === requested)
        ? requested
        : groups[0]?.folder || "uploads";

  const activeGroup = groups.find((g) => g.folder === activeFolder);
  const showingUploads = activeFolder === "uploads";
  const allItems = showingUploads
    ? uploads.map((m) => ({
        key: String(m.id),
        relativePath: m.relativePath,
        originalName: m.originalName,
        mimeType: m.mimeType,
      }))
    : (activeGroup?.items || []).map((m) => ({
        key: m.relativePath,
        relativePath: m.relativePath,
        originalName: m.originalName,
        mimeType: m.mimeType,
      }));

  const totalPages = Math.max(1, Math.ceil(allItems.length / PAGE_SIZE));
  const requestedPage = Number(sp.page || "1");
  const page =
    Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= totalPages
      ? requestedPage
      : 1;
  const start = (page - 1) * PAGE_SIZE;
  const visible = allItems.slice(start, start + PAGE_SIZE);

  const folderOptions = [
    ...groups.map((group) => ({
      value: group.folder,
      label: `${folderLabel(group.folder)} (${group.count})`,
    })),
    { value: "uploads", label: `Uploads (${uploads.length})` },
  ];

  const pageItems = compactPageItems(page, totalPages);

  const rangeStart = allItems.length === 0 ? 0 : start + 1;
  const rangeEnd = Math.min(start + PAGE_SIZE, allItems.length);

  return (
    <WorkspaceShell title="Media Library" actions={<MediaUploadButton />}>
      <section className="ws-panel">
        <div className="ws-media-toolbar">
          <MediaFolderSelect folders={folderOptions} activeFolder={activeFolder} />
          <p className="ws-media-toolbar-meta">
            {allItems.length === 0
              ? "No files"
              : totalPages > 1
                ? `${rangeStart}–${rangeEnd} of ${allItems.length}`
                : `${allItems.length} file${allItems.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {visible.length === 0 ? (
          <p className="ws-empty">
            {showingUploads ? "No uploads yet. Use Upload files in the header." : "No images in this folder."}
          </p>
        ) : (
          <MediaLibraryGrid key={`${activeFolder}-${page}`} items={visible} />
        )}

        {totalPages > 1 ? (
          <nav className="ws-media-pager" aria-label="Media pages">
            {page > 1 ? (
              <Link href={pageHref(activeFolder, page - 1)} className="btn btn-secondary">
                Previous
              </Link>
            ) : (
              <span className="btn btn-secondary ws-btn-disabled">
                Previous
              </span>
            )}
            <div className="ws-media-pager-pages">
              {pageItems.map((item, index) =>
                item === "ellipsis" ? (
                  <span key={`e-${index}`} className="ws-media-page-ellipsis" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <Link
                    key={item}
                    href={pageHref(activeFolder, item)}
                    className={`ws-media-page${item === page ? " is-active" : ""}`}
                    aria-current={item === page ? "page" : undefined}
                  >
                    {item}
                  </Link>
                )
              )}
            </div>
            {page < totalPages ? (
              <Link href={pageHref(activeFolder, page + 1)} className="btn btn-secondary">
                Next
              </Link>
            ) : (
              <span className="btn btn-secondary ws-btn-disabled">
                Next
              </span>
            )}
          </nav>
        ) : null}
      </section>
    </WorkspaceShell>
  );
}
