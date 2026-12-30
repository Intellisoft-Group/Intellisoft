import { removeProjectAction } from "@/app/workspace/content/projects/actions";
import { CmsListPanel } from "@/components/workspace/cms/CmsListPanel";
import type { ProjectItem } from "@/lib/cms-modules";

export function ProjectsManager({ items, saved }: { items: ProjectItem[]; saved?: boolean }) {
  return (
    <CmsListPanel
      saved={saved}
      savedMessage="Projects updated."
      emptyMessage="No projects yet. Add a case study."
      removeAction={removeProjectAction}
      rows={items.map((item, index) => ({
        key: `${item.id || item.title}-${index}`,
        primary: item.title || item.brand || "Untitled",
        secondary: [item.brand, item.industry].filter(Boolean).join(" · "),
        imageSrc: item.image,
        initials: (item.brand || item.title || "?").slice(0, 2).toUpperCase(),
        editHref: `/workspace/content/projects/edit?index=${index}`,
        removeIndex: index,
      }))}
    />
  );
}
