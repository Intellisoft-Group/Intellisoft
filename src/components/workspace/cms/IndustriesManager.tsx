import { removeIndustryAction } from "@/app/workspace/content/industries/actions";
import { CmsListPanel } from "@/components/workspace/cms/CmsListPanel";
import type { IndustryItem } from "@/lib/cms-modules";

export function IndustriesManager({ items, saved }: { items: IndustryItem[]; saved?: boolean }) {
  return (
    <CmsListPanel
      saved={saved}
      savedMessage="Industries updated."
      emptyMessage="No industries yet. Add the first industry page."
      removeAction={removeIndustryAction}
      rows={items.map((item, index) => ({
        key: `${item.id || item.name}-${index}`,
        primary: item.name || "Untitled",
        secondary: item.summary,
        imageSrc: item.image,
        initials: (item.name || "?").slice(0, 2).toUpperCase(),
        editHref: `/workspace/content/industries/edit?index=${index}`,
        removeIndex: index,
      }))}
    />
  );
}
