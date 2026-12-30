import Link from "next/link";
import { deactivateUserAction } from "@/app/workspace/users/actions";
import { ConfirmSubmitButton } from "@/components/workspace/ConfirmSubmitButton";

const ROLE_LABELS: Record<string, string> = {
  sales: "Sales",
  support: "Support",
  editor: "Editor",
  admin: "Admin",
  super_admin: "Super Admin",
};

function roleLabel(role: string) {
  return ROLE_LABELS[role] || role;
}

export function UsersManager({
  users,
  currentUserId,
  saved,
  error,
}: {
  users: {
    id: number;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
  }[];
  currentUserId: number;
  saved?: boolean;
  error?: string;
}) {
  return (
    <div className="ws-people">
      {saved ? <div className="ws-alert ws-alert-success">Users updated.</div> : null}
      {error === "self" ? (
        <div className="ws-alert ws-alert-error">You cannot deactivate your own account.</div>
      ) : null}

      <section className="ws-panel">
        {users.length === 0 ? (
          <p className="ws-empty">No users yet. Add the first workspace user.</p>
        ) : (
          <ul className="ws-people-list">
            {users.map((user) => (
              <li key={user.id} className="ws-people-row">
                <div className="ws-people-main">
                  <div className="ws-people-avatar ws-people-avatar-empty">
                    {(user.name || "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="ws-people-copy">
                    <div className="ws-people-name">
                      {user.name || "Untitled"}
                      {!user.isActive ? (
                        <span className="ws-badge ws-badge-draft ws-badge-inline">
                          Inactive
                        </span>
                      ) : null}
                    </div>
                    <div className="ws-muted">
                      {[user.email, roleLabel(user.role)].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>
                <div className="ws-people-actions">
                  <Link href={`/workspace/profile?id=${user.id}`} className="btn btn-secondary">
                    Profile
                  </Link>
                  <Link href={`/workspace/users/edit?id=${user.id}`} className="btn btn-secondary">
                    Edit
                  </Link>
                  {user.id !== currentUserId && user.isActive ? (
                    <form action={deactivateUserAction}>
                      <input type="hidden" name="id" value={user.id} />
                      <ConfirmSubmitButton
                        className="ws-link-btn"
                        message={`Deactivate ${user.name || "this user"}?`}
                      >
                        Remove
                      </ConfirmSubmitButton>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
