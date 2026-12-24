import { removeOpeningAction, saveCareersCopyAction } from "@/app/workspace/content/careers/actions";
import { CmsListPanel } from "@/components/workspace/cms/CmsListPanel";
import type { CareerOpening } from "@/lib/cms-modules";

export function CareersManager({
  banner,
  intro,
  openings,
  saved,
}: {
  banner: string;
  intro: string;
  openings: CareerOpening[];
  saved?: boolean;
}) {
  return (
    <CmsListPanel
      saved={saved}
      savedMessage="Careers updated."
      emptyMessage="No job openings yet. Add a role."
      removeAction={removeOpeningAction}
      leading={
        <form action={saveCareersCopyAction} className="ws-profile-card ws-careers-copy">
          <h2>Page copy</h2>
          <label className="ws-label">
            Banner notice
            <textarea name="banner" rows={2} defaultValue={banner} />
          </label>
          <label className="ws-label">
            Introduction
            <textarea name="intro" rows={3} defaultValue={intro} />
          </label>
          <div className="ws-actions">
            <button type="submit" className="btn btn-secondary">
              Save page copy
            </button>
          </div>
        </form>
      }
      rows={openings.map((item, index) => ({
        key: `${item.id || item.title}-${index}`,
        primary: item.title || "Untitled",
        secondary: [item.type, item.team].filter(Boolean).join(" · "),
        initials: (item.title || "?").slice(0, 2).toUpperCase(),
        editHref: `/workspace/content/careers/edit?index=${index}`,
        removeIndex: index,
      }))}
    />
  );
}
