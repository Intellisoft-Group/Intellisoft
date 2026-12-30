"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { getEditableContent, saveContent } from "@/lib/content";
import { initialsFromName, normalizeTeam, parseOrder, reorderByIndex, type TeamMember } from "@/lib/people-content";

async function requireEditor() {
  const user = await getSessionUser();
  if (!canManageContent(user) || !user) redirect("/workspace");
  return user;
}

function memberFromForm(formData: FormData): TeamMember {
  const name = String(formData.get("name") || "").trim();
  const initialsRaw = String(formData.get("initials") || "").trim();
  return {
    name,
    title: String(formData.get("title") || "").trim(),
    department: String(formData.get("department") || "").trim(),
    initials: initialsRaw || initialsFromName(name),
    portrait: String(formData.get("portrait") || "").trim(),
    summary: String(formData.get("summary") || "").trim(),
  };
}

function toPersistable(doc: ReturnType<typeof normalizeTeam>) {
  return {
    title: doc.title,
    lead: doc.lead,
    members: doc.members,
  };
}

export async function reorderTeamMembersAction(formData: FormData) {
  const user = await requireEditor();
  const doc = normalizeTeam(await getEditableContent("team"));
  const order = parseOrder(String(formData.get("order") || ""), doc.members.length);
  const members = order ? reorderByIndex(doc.members, order) : null;
  if (!members) {
    redirect("/workspace/content/team");
  }
  await saveContent("team", toPersistable({ ...doc, members }), user.id, true);
  revalidatePath("/", "layout");
  redirect("/workspace/content/team?saved=1");
}

export async function removeTeamMemberAction(formData: FormData) {
  const user = await requireEditor();
  const index = Number(formData.get("index"));
  const doc = normalizeTeam(await getEditableContent("team"));
  if (!Number.isInteger(index) || index < 0 || index >= doc.members.length) {
    redirect("/workspace/content/team");
  }
  doc.members.splice(index, 1);
  await saveContent("team", toPersistable(doc), user.id, true);
  revalidatePath("/", "layout");
  redirect("/workspace/content/team?saved=1");
}

export async function saveTeamMemberAction(formData: FormData) {
  const user = await requireEditor();
  const indexRaw = String(formData.get("index") || "");
  const isNew = indexRaw === "new" || indexRaw === "";
  const index = isNew ? -1 : Number(indexRaw);
  const member = memberFromForm(formData);
  if (!member.name) {
    redirect(`/workspace/content/team/edit?${isNew ? "new=1" : `index=${index}`}&error=1`);
  }

  const doc = normalizeTeam(await getEditableContent("team"));
  if (isNew) {
    doc.members.push(member);
  } else {
    if (!Number.isInteger(index) || index < 0 || index >= doc.members.length) {
      redirect("/workspace/content/team");
    }
    doc.members[index] = member;
  }

  const publish = String(formData.get("action")) !== "draft";
  await saveContent("team", toPersistable(doc), user.id, publish);
  revalidatePath("/", "layout");
  redirect("/workspace/content/team?saved=1");
}
