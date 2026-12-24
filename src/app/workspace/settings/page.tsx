import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { canManageUsers, getSessionUser } from "@/lib/auth";
import { syncAllFromJson } from "@/lib/content";
import { SETTING_KEYS, getAllSettings, setSetting, settingEnabled } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

async function saveSettingsAction(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!canManageUsers(user)) redirect("/workspace");
  for (const key of SETTING_KEYS) {
    if (key === "maintenance_mode" || key === "show_location_links") {
      await setSetting(key, formData.get(key) === "on" ? "true" : "false");
      continue;
    }
    const value = String(formData.get(key) || "").trim();
    await setSetting(key, value);
  }
  revalidatePath("/workspace/settings");
  revalidatePath("/", "layout");
  redirect("/workspace/settings?saved=1");
}

async function refreshContentAction() {
  "use server";
  const user = await getSessionUser();
  if (!canManageUsers(user) || !user) redirect("/workspace");
  await syncAllFromJson(user.id);
  revalidatePath("/", "layout");
  redirect("/workspace/settings?synced=1");
}

async function clearCacheAction() {
  "use server";
  const user = await getSessionUser();
  if (!canManageUsers(user)) redirect("/workspace");
  const cacheRoot = path.join(process.cwd(), ".next", "cache");
  for (const name of ["images", "fetch-cache"]) {
    try {
      fs.rmSync(path.join(cacheRoot, name), { recursive: true, force: true });
    } catch {
      /* Next recreates these folders on the next request. */
    }
  }
  revalidatePath("/", "layout");
  redirect("/workspace/settings?cache=1");
}

export default async function WorkspaceSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; synced?: string; cache?: string }>;
}) {
  const user = await getSessionUser();
  if (!canManageUsers(user)) redirect("/workspace");
  const sp = await searchParams;
  const settings = await getAllSettings();
  const maintenanceOn = settingEnabled(settings.maintenance_mode);
  const locationLinksOn = settingEnabled(settings.show_location_links);

  return (
    <WorkspaceShell title="Workspace Settings">
      <form action={saveSettingsAction} className="ws-profile-page">
        {sp.saved ? <div className="ws-alert ws-alert-success">Settings saved.</div> : null}
        {sp.synced ? (
          <div className="ws-alert ws-alert-success">Website content refreshed from files.</div>
        ) : null}
        {sp.cache ? <div className="ws-alert ws-alert-success">Website cache cleared.</div> : null}

        <div className="ws-profile-top">
          <p className="ws-profile-sub">
            These settings control live notifications, blog defaults, overview banner, and public maintenance mode.
            Email features need SMTP configured in the server environment.
          </p>
        </div>

        <section className="ws-profile-card">
          <h2>Notifications</h2>
          <label className="ws-label">
            Enquiry notification email
            <input
              name="company_notify_email"
              type="email"
              defaultValue={settings.company_notify_email || ""}
              placeholder="ops@company.com"
            />
          </label>
          <p className="ws-muted ws-help">
            Overrides NOTIFY_TO when set. Staff receive new enquiry alerts here.
          </p>
          <label className="ws-label">
            Enquiry auto-reply
            <textarea
              name="enquiry_auto_reply"
              rows={4}
              defaultValue={settings.enquiry_auto_reply || ""}
              placeholder="Thanks for contacting Intellisoft. We will reply shortly."
            />
          </label>
          <p className="ws-muted ws-help-tight">
            Sent to the visitor after a successful form submit. Leave blank to disable.
          </p>
        </section>

        <section className="ws-profile-card">
          <h2>Blog</h2>
          <label className="ws-label">
            Default author name
            <input
              name="blog_default_author"
              type="text"
              defaultValue={settings.blog_default_author || ""}
              placeholder="Intellisoft Editorial"
            />
          </label>
          <p className="ws-muted ws-help-tight">
            Used on published posts when the author account name is unavailable.
          </p>
        </section>

        <section className="ws-profile-card">
          <h2>Public website maintenance</h2>
          <p className="ws-muted ws-help-tight">
            Current state:{" "}
            <span className={maintenanceOn ? "ws-badge ws-badge-scheduled" : "ws-badge ws-badge-published"}>
              {maintenanceOn ? "On" : "Off"}
            </span>
          </p>
          <label className="ws-check">
            <input name="maintenance_mode" type="checkbox" defaultChecked={maintenanceOn} />
            Turn maintenance mode on
          </label>
          <p className="ws-muted ws-help">
            When this is on, public pages show the maintenance screen. Workspace sign-in stays available for staff.
            Save settings after changing this switch.
          </p>
        </section>

        <section className="ws-profile-card">
          <h2>Workspace</h2>
          <label className="ws-label">
            Dashboard banner
            <textarea
              name="workspace_banner"
              rows={3}
              defaultValue={settings.workspace_banner || ""}
              placeholder="Optional notice shown at the top of the overview"
            />
          </label>
          <label className="ws-check">
            <input name="show_location_links" type="checkbox" defaultChecked={locationLinksOn} />
            Show location links on the public website
          </label>
          <p className="ws-muted ws-help">
            Location pages stay published for search. Leave this off to keep city and state links off the homepage, service pages, and footer.
          </p>
        </section>

        <div className="ws-profile-sticky">
          <button type="submit" className="btn btn-primary">
            Save settings
          </button>
        </div>
      </form>

      <section className="ws-profile-card ws-settings-follow">
        <h2>Website content</h2>
        <p className="ws-muted ws-help-tight">
          Pull the latest content from website files into the admin after updates made outside this
          workspace.
        </p>
        <form action={refreshContentAction}>
          <button type="submit" className="btn btn-secondary">
            Refresh from files
          </button>
        </form>
      </section>

      <section className="ws-profile-card ws-settings-follow">
        <h2>Website cache</h2>
        <p className="ws-muted ws-help-tight">
          Clear the website cache stored on this computer after content, image, or setting changes.
        </p>
        <form action={clearCacheAction}>
          <button type="submit" className="btn btn-secondary">
            Clear cache
          </button>
        </form>
      </section>
    </WorkspaceShell>
  );
}
