"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canEditWriterProfile, getSessionUser } from "@/lib/auth";
import { removeBlogAuthorFile, safeAuthorPhoto, safeAuthorSlug } from "@/lib/blog-authors";
import { slugify } from "@/lib/blog";
import { publishWriterPublicProfile, uniqueAuthorSlug } from "@/lib/workspace-blog-authors";

function profilePath(userId: number, meId: number, query = "") {
  const base = userId === meId ? "/workspace/profile" : `/workspace/profile?id=${userId}`;
  if (!query) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${query}`;
}

export async function saveWriterProfileAction(formData: FormData) {
  const me = await getSessionUser();
  if (!me) redirect("/workspace/login");

  const targetId = Number(formData.get("id") || me.id);
  if (!canEditWriterProfile(me, targetId)) redirect("/workspace/profile");

  const db = getDb();
  if (!db) redirect(profilePath(targetId, me.id));

  const name = String(formData.get("name") || "").trim().slice(0, 120);
  const title = String(formData.get("title") || "").trim().slice(0, 120);
  const bio = String(formData.get("bio") || "").trim().slice(0, 400);
  const requestedSlug = String(formData.get("slug") || "").trim();
  const photo = safeAuthorPhoto(String(formData.get("profile_photo") || ""));

  if (!name) redirect(profilePath(targetId, me.id, "error=name"));
  if (requestedSlug && !safeAuthorSlug(slugify(requestedSlug))) {
    redirect(profilePath(targetId, me.id, "error=slug"));
  }

  const slug = await uniqueAuthorSlug(targetId, name, requestedSlug || name);

  const [current] = await db
    .select({ profileSlug: schema.workspaceUsers.profileSlug })
    .from(schema.workspaceUsers)
    .where(eq(schema.workspaceUsers.id, targetId))
    .limit(1);

  await db
    .update(schema.workspaceUsers)
    .set({
      name,
      profileSlug: slug,
      profilePhoto: photo || null,
      profileTitle: title || null,
      profileBio: bio || null,
      updatedAt: new Date(),
    })
    .where(eq(schema.workspaceUsers.id, targetId));

  if (current?.profileSlug && current.profileSlug !== slug) {
    removeBlogAuthorFile(current.profileSlug);
  }

  await publishWriterPublicProfile(targetId, { createIfMissing: true, refreshPosts: true });

  revalidatePath("/workspace/profile");
  revalidatePath("/workspace/users");
  revalidatePath("/blog");
  revalidatePath(`/blog/writer/${slug}`);
  revalidatePath(`/blog/author/${slug}`);
  redirect(profilePath(targetId, me.id, "saved=1"));
}
