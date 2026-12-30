"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canManageContent, getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/blog";
import { syncAllWorkspacePostsToFiles } from "@/lib/workspace-blog-sync";

const LIST = "/workspace/blog/categories";
const EDIT = "/workspace/blog/categories/edit";

async function requireEditor() {
  const user = await getSessionUser();
  if (!canManageContent(user) || !user) redirect("/workspace");
  return user;
}

function listPath(kind: string) {
  return `${LIST}?tab=${kind === "tag" ? "tags" : "categories"}`;
}

export async function deleteCategoryAction(formData: FormData) {
  await requireEditor();
  const db = getDb();
  if (!db) redirect(LIST);
  const id = Number(formData.get("id") || 0);
  if (id > 0) {
    await db.delete(schema.workspaceBlogCategories).where(eq(schema.workspaceBlogCategories.id, id));
    await syncAllWorkspacePostsToFiles();
  }
  revalidatePath(LIST);
  revalidatePath("/blog");
  redirect(`${listPath("category")}&saved=1`);
}

export async function deleteTagAction(formData: FormData) {
  await requireEditor();
  const db = getDb();
  if (!db) redirect(LIST);
  const id = Number(formData.get("id") || 0);
  if (id > 0) {
    await db.delete(schema.workspaceBlogTags).where(eq(schema.workspaceBlogTags.id, id));
    await syncAllWorkspacePostsToFiles();
  }
  revalidatePath(LIST);
  revalidatePath("/blog");
  redirect(`${listPath("tag")}&saved=1`);
}

export async function saveTaxonomyAction(formData: FormData) {
  await requireEditor();
  const db = getDb();
  if (!db) redirect(LIST);

  const kind = String(formData.get("kind") || "category") === "tag" ? "tag" : "category";
  const idRaw = String(formData.get("id") || "");
  const isNew = idRaw === "new" || idRaw === "" || idRaw === "0";
  const id = isNew ? 0 : Number(idRaw);
  const name = String(formData.get("name") || "").trim();
  const slugInput = String(formData.get("slug") || "").trim();

  if (!name) {
    redirect(`${EDIT}?kind=${kind}&${isNew ? "new=1" : `id=${id}`}&error=1`);
  }

  const slug = slugify(slugInput || name);

  try {
    if (kind === "category") {
      if (isNew) {
        await db.insert(schema.workspaceBlogCategories).values({ name, slug });
      } else {
        await db
          .update(schema.workspaceBlogCategories)
          .set({ name, slug })
          .where(eq(schema.workspaceBlogCategories.id, id));
      }
    } else if (isNew) {
      await db.insert(schema.workspaceBlogTags).values({ name, slug });
    } else {
      await db.update(schema.workspaceBlogTags).set({ name, slug }).where(eq(schema.workspaceBlogTags.id, id));
    }
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code || "")
        : typeof error === "object" && error && "cause" in error && typeof (error as { cause?: { code?: string } }).cause?.code === "string"
          ? String((error as { cause?: { code?: string } }).cause?.code)
          : "";
    redirect(`${EDIT}?kind=${kind}&${isNew ? "new=1" : `id=${id}`}&error=${code === "23505" ? "slug" : "save"}`);
  }

  await syncAllWorkspacePostsToFiles();
  revalidatePath(LIST);
  revalidatePath("/blog");
  redirect(`${listPath(kind)}&saved=1`);
}
