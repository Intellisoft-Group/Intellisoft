"use server";

import { removeArrayItem, requireCmsEditor, upsertArrayItem } from "@/lib/cms-catalog";

const LIST = "/workspace/content/testimonials";
const EDIT = "/workspace/content/testimonials/edit";

export async function removeTestimonialAction(formData: FormData) {
  const user = await requireCmsEditor();
  await removeArrayItem({
    moduleKey: "testimonials",
    arrayKey: "testimonials",
    listPath: LIST,
    index: Number(formData.get("index")),
    userId: user.id,
  });
}

export async function saveTestimonialAction(formData: FormData) {
  const user = await requireCmsEditor();
  const author = String(formData.get("author") || "").trim();
  await upsertArrayItem({
    moduleKey: "testimonials",
    arrayKey: "testimonials",
    listPath: LIST,
    editPath: EDIT,
    indexRaw: String(formData.get("index") || ""),
    item: author
      ? {
          author,
          role: String(formData.get("role") || "").trim(),
          quote: String(formData.get("quote") || "").trim(),
        }
      : null,
    publish: String(formData.get("action")) !== "draft",
    userId: user.id,
  });
}
