import { removeTestimonialAction } from "@/app/workspace/content/testimonials/actions";
import { CmsListPanel } from "@/components/workspace/cms/CmsListPanel";

export function TestimonialsManager({
  items,
  saved,
}: {
  items: { author: string; role: string; quote: string }[];
  saved?: boolean;
}) {
  return (
    <CmsListPanel
      saved={saved}
      savedMessage="Testimonials updated."
      emptyMessage="No testimonials yet. Add the first client quote."
      removeAction={removeTestimonialAction}
      rows={items.map((item, index) => ({
        key: `${item.author}-${index}`,
        primary: item.author || "Untitled",
        secondary: item.role || "No role",
        initials: (item.author || "?").slice(0, 2).toUpperCase(),
        editHref: `/workspace/content/testimonials/edit?index=${index}`,
        removeIndex: index,
      }))}
    />
  );
}
