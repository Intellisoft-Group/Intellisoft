import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { PortraitField } from "@/components/workspace/PortraitField";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { getDb, schema } from "@/db";
import { canEditWriterProfile, getSessionUser } from "@/lib/auth";
import { authorSlugFromName } from "@/lib/blog-authors";
import { listWorkspaceImages } from "@/lib/workspace-media";
import { saveWriterProfileAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function WriterProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; saved?: string; error?: string }>;
}) {
  const me = await getSessionUser();
  if (!me) redirect("/workspace/login");

  const sp = await searchParams;
  const requestedId = Number(sp.id || 0);
  const targetId = requestedId > 0 ? requestedId : me.id;
  if (!canEditWriterProfile(me, targetId)) redirect("/workspace/profile");

  const db = getDb();
  if (!db) {
    return (
      <WorkspaceShell title="My profile">
        <p className="ws-muted">Database is not configured.</p>
      </WorkspaceShell>
    );
  }

  const [user] = await db
    .select({
      id: schema.workspaceUsers.id,
      name: schema.workspaceUsers.name,
      isActive: schema.workspaceUsers.isActive,
      profileSlug: schema.workspaceUsers.profileSlug,
      profilePhoto: schema.workspaceUsers.profilePhoto,
      profileTitle: schema.workspaceUsers.profileTitle,
      profileBio: schema.workspaceUsers.profileBio,
    })
    .from(schema.workspaceUsers)
    .where(eq(schema.workspaceUsers.id, targetId))
    .limit(1);

  if (!user) redirect(targetId === me.id ? "/workspace" : "/workspace/users");

  const media = await listWorkspaceImages();
  const slug = user.profileSlug || authorSlugFromName(user.name);
  const publicHref = user.profileSlug ? `/blog/writer/${user.profileSlug}/` : "";
  const editingOther = user.id !== me.id;
  const errorMsg =
    sp.error === "name"
      ? "Name is required."
      : sp.error === "slug"
        ? "Use letters, numbers, and hyphens for the public page address."
        : null;

  return (
    <WorkspaceShell
      title={editingOther ? `Edit ${user.name}` : "My profile"}
      actions={
        <WorkspaceEditActions
          backHref={editingOther ? "/workspace/users" : "/workspace"}
          backLabel={editingOther ? "Back to Users & Roles" : "Back to Overview"}
          saveLabel="Save profile"
        />
      }
    >
      <form id="ws-edit-form" action={saveWriterProfileAction} className="ws-profile-page">
        <input type="hidden" name="id" value={user.id} />

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            {editingOther
              ? "Update this writer's public photo, title, and short bio."
              : "Set the photo, title, and short bio that appear with your articles."}
          </p>
        </div>

        {sp.saved === "1" ? <div className="ws-alert ws-alert-success">Profile saved.</div> : null}
        {errorMsg ? <div className="ws-alert ws-alert-error">{errorMsg}</div> : null}
        {!user.isActive ? (
          <div className="ws-alert ws-alert-error">This account is inactive, so the public writer page is hidden.</div>
        ) : null}

        <div className="ws-profile-layout">
          <aside className="ws-profile-aside">
            <section className="ws-profile-card">
              <h2>Profile photo</h2>
              <PortraitField name="profile_photo" defaultValue={user.profilePhoto || ""} items={media} />
            </section>
          </aside>

          <div className="ws-profile-main">
            <section className="ws-profile-card">
              <h2>Public profile</h2>
              <label className="ws-label">
                Full name
                <input name="name" type="text" required defaultValue={user.name} maxLength={120} />
              </label>
              <label className="ws-label">
                Title
                <input
                  name="title"
                  type="text"
                  defaultValue={user.profileTitle || ""}
                  maxLength={120}
                  placeholder="e.g. Content writer"
                />
              </label>
              <label className="ws-label">
                Short bio
                <textarea
                  name="bio"
                  rows={4}
                  defaultValue={user.profileBio || ""}
                  maxLength={400}
                  placeholder="A short introduction shown on your writer page"
                />
              </label>
              <label className="ws-label">
                Public page address
                <input name="slug" type="text" defaultValue={slug} maxLength={140} />
              </label>
              {publicHref ? (
                <p className="ws-muted">
                  Public page:{" "}
                  <Link href={publicHref} target="_blank">
                    {publicHref}
                  </Link>
                </p>
              ) : (
                <p className="ws-muted">Save this profile to publish the writer page.</p>
              )}
            </section>
          </div>
        </div>

        <div className="ws-profile-sticky">
          <Link href={editingOther ? "/workspace/users" : "/workspace"} className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            Save profile
          </button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
