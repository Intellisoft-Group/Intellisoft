import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceChrome } from "@/components/WorkspaceChrome";
import { WorkspaceNavIcon, moduleIcon } from "@/components/WorkspaceNavIcon";
import { WorkspaceNavLink } from "@/components/WorkspaceNavLink";
import {
  canAccessInquiries,
  canManageContent,
  canManageUsers,
  canWriteBlog,
  destroySession,
  getSessionUser,
} from "@/lib/auth";
import { CONTENT_MODULES, type ContentModuleKey } from "@/lib/modules";

const WEBSITE_MODULES: ContentModuleKey[] = [
  "projects",
  "industries",
  "testimonials",
  "leadership",
  "team",
  "careers",
];

async function logoutAction() {
  "use server";
  await destroySession();
  redirect("/workspace/login");
}

function roleLabel(role: string) {
  return role.replace(/_/g, " ");
}

export async function WorkspaceShell({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/workspace/login");

  const showPipeline = canAccessInquiries(user);
  const showBlog = canWriteBlog(user);
  const showCms = canManageContent(user);
  const showUsers = canManageUsers(user);
  const showPublishing = showBlog || showCms;

  const aside = (
    <>
      <Link className="ws-brand" href="/workspace" aria-label="Intellisoft">
        <img
          src="/assets/images/intellisoft-logo.png"
          alt="Intellisoft"
          width={160}
          height={40}
        />
        <span className="ws-brand-kicker">Workspace</span>
      </Link>
      <nav className="ws-nav">
        <WorkspaceNavLink href="/workspace" icon="overview" exact>
          Overview
        </WorkspaceNavLink>
        <WorkspaceNavLink href="/workspace/profile" icon="profile" match={["/workspace/profile"]}>
          My profile
        </WorkspaceNavLink>

        {showPipeline ? (
          <>
            <div className="ws-nav-section">Pipeline</div>
            <WorkspaceNavLink href="/workspace/inquiries/contact" icon="contacts">
              Contacts
            </WorkspaceNavLink>
            <WorkspaceNavLink href="/workspace/inquiries/quote" icon="enquiries">
              Enquiries
            </WorkspaceNavLink>
            <WorkspaceNavLink href="/workspace/inquiries/campaign" icon="campaign">
              Campaign Leads
            </WorkspaceNavLink>
          </>
        ) : null}

        {showPublishing ? (
          <>
            <div className="ws-nav-section">Publishing</div>
            {showBlog ? (
              <WorkspaceNavLink
                href="/workspace/blog"
                icon="blog"
                exact
                match={["/workspace/blog/edit", "/workspace/blog/preview"]}
              >
                Blog Posts
              </WorkspaceNavLink>
            ) : null}
            {showCms ? (
              <WorkspaceNavLink
                href="/workspace/blog/categories"
                icon="categories"
                match={["/workspace/blog/categories/edit"]}
              >
                Categories &amp; Tags
              </WorkspaceNavLink>
            ) : null}
            {showBlog ? (
              <WorkspaceNavLink href="/workspace/media" icon="media">
                Media Library
              </WorkspaceNavLink>
            ) : null}
          </>
        ) : null}

        {showCms ? (
          <>
            <div className="ws-nav-section">Website</div>
            {WEBSITE_MODULES.map((key) => (
              <WorkspaceNavLink key={key} href={`/workspace/content/${key}`} icon={moduleIcon(key)}>
                {CONTENT_MODULES[key]}
              </WorkspaceNavLink>
            ))}
          </>
        ) : null}

        {showUsers ? (
          <>
            <div className="ws-nav-section">Administration</div>
            <WorkspaceNavLink href="/workspace/users" icon="users">
              Users &amp; Roles
            </WorkspaceNavLink>
            <WorkspaceNavLink href="/workspace/settings" icon="settings">
              Workspace Settings
            </WorkspaceNavLink>
          </>
        ) : null}
      </nav>

      <div className="ws-aside-foot">
        <div className="ws-account">
          <div className="ws-account-name">{user.name}</div>
          <div className="ws-account-role">{roleLabel(user.role)}</div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="ws-logout-btn">
            <WorkspaceNavIcon name="logout" />
            <span>Log out</span>
          </button>
        </form>
      </div>
    </>
  );

  return (
    <WorkspaceChrome aside={aside} title={title} actions={actions}>
      {children}
    </WorkspaceChrome>
  );
}
