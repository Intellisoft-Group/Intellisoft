"use server";

import { formLines, removeArrayItem, requireCmsEditor, upsertArrayItem } from "@/lib/cms-catalog";
import { ensureId } from "@/lib/cms-modules";

const LIST = "/workspace/content/projects";
const EDIT = "/workspace/content/projects/edit";

export async function removeProjectAction(formData: FormData) {
  const user = await requireCmsEditor();
  await removeArrayItem({
    moduleKey: "projects",
    arrayKey: "projects",
    listPath: LIST,
    index: Number(formData.get("index")),
    userId: user.id,
  });
}

export async function saveProjectAction(formData: FormData) {
  const user = await requireCmsEditor();
  const title = String(formData.get("title") || "").trim();
  const brand = String(formData.get("brand") || "").trim();
  await upsertArrayItem({
    moduleKey: "projects",
    arrayKey: "projects",
    listPath: LIST,
    editPath: EDIT,
    indexRaw: String(formData.get("index") || ""),
    item: title
      ? {
          id: ensureId(String(formData.get("id") || ""), brand || title),
          brand,
          title,
          industry: String(formData.get("industry") || "").trim(),
          website: String(formData.get("website") || "").trim(),
          summary: String(formData.get("summary") || "").trim(),
          outcome: String(formData.get("outcome") || "").trim(),
          tags: formLines(formData, "tags"),
          image: String(formData.get("portrait") || formData.get("image") || "").trim(),
          featured: formData.get("featured") === "on",
          stack: formLines(formData, "stack"),
          architecture: String(formData.get("architecture") || "").trim(),
          features: formLines(formData, "features"),
          deliverables: formLines(formData, "deliverables"),
        }
      : null,
    publish: String(formData.get("action")) !== "draft",
    userId: user.id,
  });
}
