"use server";

import { loadDoc, removeArrayItem, requireCmsEditor, saveDoc, upsertArrayItem } from "@/lib/cms-catalog";
import { ensureId, normalizeCareers } from "@/lib/cms-modules";
import { redirect } from "next/navigation";

const LIST = "/workspace/content/careers";
const EDIT = "/workspace/content/careers/edit";

export async function saveCareersCopyAction(formData: FormData) {
  const user = await requireCmsEditor();
  const doc = normalizeCareers(await loadDoc("careers"));
  doc.banner = String(formData.get("banner") || "").trim();
  doc.intro = String(formData.get("intro") || "").trim();
  await saveDoc("careers", doc as unknown as Record<string, unknown>, user.id, true);
  redirect(`${LIST}?saved=1`);
}

export async function removeOpeningAction(formData: FormData) {
  const user = await requireCmsEditor();
  await removeArrayItem({
    moduleKey: "careers",
    arrayKey: "openings",
    listPath: LIST,
    index: Number(formData.get("index")),
    userId: user.id,
  });
}

export async function saveOpeningAction(formData: FormData) {
  const user = await requireCmsEditor();
  const title = String(formData.get("title") || "").trim();
  await upsertArrayItem({
    moduleKey: "careers",
    arrayKey: "openings",
    listPath: LIST,
    editPath: EDIT,
    indexRaw: String(formData.get("index") || ""),
    item: title
      ? {
          id: ensureId(String(formData.get("id") || ""), title),
          title,
          type: String(formData.get("type") || "Full-time").trim(),
          team: String(formData.get("team") || "").trim(),
        }
      : null,
    publish: String(formData.get("action")) !== "draft",
    userId: user.id,
  });
}
