"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { canManageUsers, getSessionUser, normalizeRole } from "@/lib/auth";
import { publishWriterPublicProfile } from "@/lib/workspace-blog-authors";

const LIST = "/workspace/users";
const EDIT = "/workspace/users/edit";

async function requireUsersAdmin() {
  const me = await getSessionUser();
  if (!canManageUsers(me) || !me) redirect("/workspace");
  return me;
}

export async function deactivateUserAction(formData: FormData) {
  const me = await requireUsersAdmin();
  const db = getDb();
  if (!db) redirect(LIST);
  const id = Number(formData.get("id"));
  if (!id || id === me.id) redirect(`${LIST}?error=self`);
  await db
    .update(schema.workspaceUsers)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(schema.workspaceUsers.id, id));
  await publishWriterPublicProfile(id, { refreshPosts: true });
  revalidatePath(LIST);
  redirect(`${LIST}?saved=1`);
}

export async function saveUserAction(formData: FormData) {
  const me = await requireUsersAdmin();
  const db = getDb();
  if (!db) redirect(LIST);

  const idRaw = String(formData.get("id") || "");
  const isNew = idRaw === "new" || idRaw === "" || idRaw === "0";
  const id = isNew ? 0 : Number(idRaw);
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const role = normalizeRole(String(formData.get("role") || "sales"));
  const isActive = formData.get("is_active") === "on";
  const password = String(formData.get("password") || "");

  if (!name || !email) {
    redirect(`${EDIT}?${isNew ? "new=1" : `id=${id}`}&error=1`);
  }

  if (isNew) {
    if (password.length < 8) {
      redirect(`${EDIT}?new=1&error=password`);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      await db.insert(schema.workspaceUsers).values({
        name,
        email,
        passwordHash,
        role,
        isActive: true,
      });
    } catch (error) {
      const code =
        typeof error === "object" && error && "code" in error
          ? String((error as { code?: string }).code || "")
          : typeof error === "object" && error && "cause" in error && typeof (error as { cause?: { code?: string } }).cause?.code === "string"
            ? String((error as { cause?: { code?: string } }).cause?.code)
            : "";
      redirect(`${EDIT}?new=1&error=${code === "23505" ? "email" : "save"}`);
    }
  } else {
    if (!Number.isInteger(id) || id <= 0) redirect(LIST);
    const patch: {
      name: string;
      email: string;
      role: string;
      isActive: boolean;
      passwordHash?: string;
      updatedAt: Date;
    } = {
      name,
      email,
      role,
      isActive: id === me.id ? true : isActive,
      updatedAt: new Date(),
    };
    if (password.length >= 8) {
      patch.passwordHash = await bcrypt.hash(password, 12);
    } else if (password.length > 0) {
      redirect(`${EDIT}?id=${id}&error=password`);
    }
    try {
      await db.update(schema.workspaceUsers).set(patch).where(eq(schema.workspaceUsers.id, id));
    } catch (error) {
      const code =
        typeof error === "object" && error && "code" in error
          ? String((error as { code?: string }).code || "")
          : typeof error === "object" && error && "cause" in error && typeof (error as { cause?: { code?: string } }).cause?.code === "string"
            ? String((error as { cause?: { code?: string } }).cause?.code)
            : "";
      redirect(`${EDIT}?id=${id}&error=${code === "23505" ? "email" : "save"}`);
    }
    await publishWriterPublicProfile(id, { refreshPosts: true });
  }

  revalidatePath(LIST);
  redirect(`${LIST}?saved=1`);
}
