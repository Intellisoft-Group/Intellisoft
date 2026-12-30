"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent, saveContent } from "@/lib/content";
import {
  initialsFromName,
  normalizeLeadership,
  parseOrder,
  reorderByIndex,
  slugifyName,
  type Leader,
} from "@/lib/people-content";

async function requireEditor() {
  const user = await getSessionUser();
  if (!canManageContent(user) || !user) redirect("/workspace");
  return user;
}

function parseLines(formData: FormData, key: string): string[] {
  const all = formData.getAll(`${key}[]`).map((v) => String(v).trim()).filter(Boolean);
  return all;
}

function leaderFromForm(formData: FormData): Leader {
  const name = String(formData.get("name") || "").trim();
  const slugRaw = String(formData.get("slug") || "").trim();
  const initialsRaw = String(formData.get("initials") || "").trim();
  return {
    name,
    title: String(formData.get("title") || "").trim(),
    slug: slugRaw || slugifyName(name),
    portrait: String(formData.get("portrait") || "").trim(),
    initials: initialsRaw || initialsFromName(name),
    summary: String(formData.get("summary") || "").trim(),
    paragraphs: parseLines(formData, "paragraphs"),
    focus: parseLines(formData, "focus"),
  };
}

export async function reorderLeadersAction(formData: FormData) {
  const user = await requireEditor();
  const doc = normalizeLeadership(await getEditableContent("leadership"));
  const order = parseOrder(String(formData.get("order") || ""), doc.leaders.length);
  const leaders = order ? reorderByIndex(doc.leaders, order) : null;
  if (!leaders) {
    redirect("/workspace/content/leadership");
  }
  await saveContent("leadership", { ...doc, leaders }, user.id, true);
  revalidatePath("/", "layout");
  redirect("/workspace/content/leadership?saved=1");
}

export async function removeLeaderAction(formData: FormData) {
  const user = await requireEditor();
  const index = Number(formData.get("index"));
  const doc = normalizeLeadership(await getEditableContent("leadership"));
  if (!Number.isInteger(index) || index < 0 || index >= doc.leaders.length) {
    redirect("/workspace/content/leadership");
  }
  doc.leaders.splice(index, 1);
  await saveContent("leadership", doc, user.id, true);
  revalidatePath("/", "layout");
  redirect("/workspace/content/leadership?saved=1");
}

export async function saveLeaderAction(formData: FormData) {
  const user = await requireEditor();
  const indexRaw = String(formData.get("index") || "");
  const isNew = indexRaw === "new" || indexRaw === "";
  const index = isNew ? -1 : Number(indexRaw);
  const leader = leaderFromForm(formData);
  if (!leader.name) {
    redirect(`/workspace/content/leadership/edit?${isNew ? "new=1" : `index=${index}`}&error=1`);
  }

  const doc = normalizeLeadership(await getEditableContent("leadership"));
  if (isNew) {
    doc.leaders.push(leader);
  } else {
    if (!Number.isInteger(index) || index < 0 || index >= doc.leaders.length) {
      redirect("/workspace/content/leadership");
    }
    doc.leaders[index] = leader;
  }

  const publish = String(formData.get("action")) !== "draft";
  await saveContent("leadership", doc, user.id, publish);
  revalidatePath("/", "layout");
  redirect("/workspace/content/leadership?saved=1");
}
