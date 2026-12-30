"use server";

import { formLines, loadDoc, removeArrayItem, requireCmsEditor, upsertArrayItem } from "@/lib/cms-catalog";
import { ensureId, parseIndustryPoints } from "@/lib/cms-modules";

const LIST = "/workspace/content/industries";
const EDIT = "/workspace/content/industries/edit";

export async function removeIndustryAction(formData: FormData) {
  const user = await requireCmsEditor();
  await removeArrayItem({
    moduleKey: "industries",
    arrayKey: "industries",
    listPath: LIST,
    index: Number(formData.get("index")),
    userId: user.id,
  });
}

export async function saveIndustryAction(formData: FormData) {
  const user = await requireCmsEditor();
  const name = String(formData.get("name") || "").trim();
  const indexRaw = String(formData.get("index") || "");
  const index = Number(indexRaw);
  const doc = await loadDoc("industries");
  const existing = Array.isArray(doc.industries) ? doc.industries : [];
  const previous =
    Number.isInteger(index) && index >= 0 && index < existing.length && existing[index] && typeof existing[index] === "object"
      ? (existing[index] as Record<string, unknown>)
      : {};
  await upsertArrayItem({
    moduleKey: "industries",
    arrayKey: "industries",
    listPath: LIST,
    editPath: EDIT,
    indexRaw,
    item: name
      ? {
          ...previous,
          id: ensureId(String(formData.get("id") || ""), name),
          name,
          summary: String(formData.get("summary") || "").trim(),
          lead: String(formData.get("lead") || "").trim(),
          metaDescription: String(formData.get("metaDescription") || "").trim(),
          overview: formLines(formData, "overview"),
          audiences: formLines(formData, "audiences"),
          capabilities: parseIndustryPoints(formLines(formData, "capabilities")),
          focus: formLines(formData, "focus"),
          challenges: formLines(formData, "challenges"),
          solutions: formLines(formData, "solutions"),
          approach: parseIndustryPoints(formLines(formData, "approach")),
          outcomes: formLines(formData, "outcomes"),
          services: formLines(formData, "services"),
          projects: formLines(formData, "projects"),
          image: String(formData.get("portrait") || formData.get("image") || "").trim(),
        }
      : null,
    publish: String(formData.get("action")) !== "draft",
    userId: user.id,
  });
}
