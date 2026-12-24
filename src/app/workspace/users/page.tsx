import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { UsersManager } from "@/components/workspace/UsersManager";
import { getDb, schema } from "@/db";
import { canManageUsers, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function WorkspaceUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const me = await getSessionUser();
  if (!canManageUsers(me) || !me) redirect("/workspace");
  const sp = await searchParams;
  const db = getDb();
  const users = db
    ? await db
        .select({
          id: schema.workspaceUsers.id,
          name: schema.workspaceUsers.name,
          email: schema.workspaceUsers.email,
          role: schema.workspaceUsers.role,
          isActive: schema.workspaceUsers.isActive,
        })
        .from(schema.workspaceUsers)
        .orderBy(schema.workspaceUsers.name)
    : [];

  return (
    <WorkspaceShell
      title="Users & Roles"
      actions={
        <Link href="/workspace/users/edit?new=1" className="btn btn-primary">
          + Add user
        </Link>
      }
    >
      <UsersManager
        users={users}
        currentUserId={me.id}
        saved={sp.saved === "1"}
        error={sp.error}
      />
    </WorkspaceShell>
  );
}
