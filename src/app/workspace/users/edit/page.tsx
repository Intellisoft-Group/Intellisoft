import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { WorkspaceEditActions } from "@/components/workspace/WorkspaceEditActions";
import { getDb, schema } from "@/db";
import { canManageUsers, getSessionUser } from "@/lib/auth";
import { saveUserAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function UserEditPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; new?: string; error?: string }>;
}) {
  const me = await getSessionUser();
  if (!canManageUsers(me) || !me) redirect("/workspace");

  const sp = await searchParams;
  const isNew = sp.new === "1" || sp.id === undefined || sp.id === "new";
  const id = isNew ? 0 : Number(sp.id);
  const db = getDb();

  if (!db) {
    return (
      <WorkspaceShell title={isNew ? "Add user" : "Edit user"}>
        <p className="ws-muted">Database is not configured.</p>
      </WorkspaceShell>
    );
  }

  const user =
    !isNew && Number.isInteger(id) && id > 0
      ? (
          await db
            .select({
              id: schema.workspaceUsers.id,
              name: schema.workspaceUsers.name,
              email: schema.workspaceUsers.email,
              role: schema.workspaceUsers.role,
              isActive: schema.workspaceUsers.isActive,
            })
            .from(schema.workspaceUsers)
            .where(eq(schema.workspaceUsers.id, id))
            .limit(1)
        )[0] || null
      : null;

  if (!isNew && !user) redirect("/workspace/users");

  const pageTitle = isNew ? "Add user" : `Edit ${user?.name || "user"}`;
  const errorMsg =
    sp.error === "password"
      ? "Password must be at least 8 characters."
      : sp.error === "email"
        ? "That email is already in use."
        : sp.error === "1"
          ? "Name and email are required."
          : sp.error === "save"
            ? "The user could not be saved. Try again."
            : null;

  return (
    <WorkspaceShell
      title={pageTitle}
      actions={
        <WorkspaceEditActions
          backHref="/workspace/users"
          backLabel="Back to Users & Roles"
          saveLabel={isNew ? "Create user" : "Save changes"}
        />
      }
    >
      <form id="ws-edit-form" action={saveUserAction} className="ws-profile-page">
        <input type="hidden" name="id" value={isNew ? "new" : String(user!.id)} />

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            {isNew
              ? "Create a workspace login for your team."
              : "Update account details, role, and password."}
          </p>
        </div>

        {errorMsg ? <div className="ws-alert ws-alert-error">{errorMsg}</div> : null}

        <section className="ws-profile-card">
          <h2>Account</h2>
          <label className="ws-label">
            Full name
            <input name="name" type="text" required defaultValue={user?.name || ""} placeholder="e.g. Priya Sharma" />
          </label>
          <label className="ws-label">
            Email
            <input
              name="email"
              type="email"
              required
              defaultValue={user?.email || ""}
              placeholder="name@company.com"
            />
          </label>
          <label className="ws-label">
            Role
            <select name="role" defaultValue={user?.role || "sales"}>
              <option value="sales">Sales — enquiries, blog, media</option>
              <option value="support">Support — enquiries, blog, media</option>
              <option value="editor">Editor — blog, media, CMS (no enquiries)</option>
              <option value="admin">Admin — enquiries + CMS + blog + media</option>
              <option value="super_admin">Super Admin — everything + users &amp; settings</option>
            </select>
          </label>
          <label className="ws-label">
            {isNew ? "Password" : "New password"}
            <input
              name="password"
              type="password"
              minLength={8}
              required={isNew}
              placeholder={isNew ? "Min 8 characters" : "Leave blank to keep current"}
              autoComplete="new-password"
            />
          </label>
          {!isNew && user && user.id !== me.id ? (
            <label className="ws-check">
              <input name="is_active" type="checkbox" defaultChecked={user.isActive} />
              Active account
            </label>
          ) : null}
          {!isNew && user && user.id === me.id ? (
            <input type="hidden" name="is_active" value="on" />
          ) : null}
          {!isNew && user ? (
            <p className="ws-muted">
              Writer profile:{" "}
              <Link href={`/workspace/profile?id=${user.id}`}>photo, title, and short bio</Link>
            </p>
          ) : null}
        </section>

        <div className="ws-profile-sticky">
          <Link href="/workspace/users" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary">
            {isNew ? "Create user" : "Save changes"}
          </button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
