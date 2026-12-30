import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { MediaDetailActions } from "@/components/workspace/MediaDetailActions";
import { canWriteBlog, getSessionUser } from "@/lib/auth";
import {
  formatBytes,
  formatFolderLabel,
  getMediaDetail,
} from "@/lib/media-detail";

export const dynamic = "force-dynamic";

export default async function MediaDetailPage({
  searchParams,
}: {
  searchParams: Promise<{ path?: string }>;
}) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) redirect("/workspace");

  const sp = await searchParams;
  const rawPath = String(sp.path || "").trim();
  if (!rawPath) notFound();

  const detail = getMediaDetail(rawPath);
  if (!detail) notFound();

  const backHref = `/workspace/media?folder=${encodeURIComponent(detail.folder)}`;
  const modified = detail.modifiedAt
    ? new Date(detail.modifiedAt).toLocaleString()
    : "—";

  return (
    <WorkspaceShell title="Image details">
      <div className="ws-profile-page">
        <div className="ws-profile-top">
          <Link href={backHref} className="ws-live-link">
            ← Back to Media Library
          </Link>
          <p className="ws-profile-sub">{detail.fileName}</p>
        </div>

        {!detail.exists ? (
          <div className="ws-alert ws-alert-error">This file was not found on disk.</div>
        ) : null}

        <div className="ws-media-detail-layout">
          <section className="ws-profile-card ws-media-detail-preview">
            <h2>Preview</h2>
            {detail.mimeType.startsWith("image/") || detail.mimeType === "image/svg+xml" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={detail.publicUrl} alt={detail.fileName} className="ws-media-detail-image" />
            ) : (
              <div className="ws-media-detail-file">PDF / file preview unavailable</div>
            )}
          </section>

          <section className="ws-profile-card">
            <h2>Details</h2>
            <dl className="ws-media-detail-list">
              <div>
                <dt>File name</dt>
                <dd>{detail.fileName}</dd>
              </div>
              <div>
                <dt>Folder</dt>
                <dd>{formatFolderLabel(detail.folder)}</dd>
              </div>
              <div>
                <dt>Path</dt>
                <dd>
                  <code>{detail.relativePath}</code>
                </dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{detail.mimeType}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{formatBytes(detail.byteSize)}</dd>
              </div>
              <div>
                <dt>Modified</dt>
                <dd>{modified}</dd>
              </div>
            </dl>

            <MediaDetailActions
              relativePath={detail.relativePath}
              publicUrl={detail.publicUrl}
              folder={detail.folder}
            />
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
