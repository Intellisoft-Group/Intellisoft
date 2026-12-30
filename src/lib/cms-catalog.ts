import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canManageContent, getSessionUser, type SessionUser } from "@/lib/auth";
import { getEditableContent, saveContent } from "@/lib/content";
import { isNewIndex } from "@/lib/cms-utils";
import type { ContentModuleKey, DataModuleKey } from "@/lib/modules";

export { formLines } from "@/lib/cms-utils";

export async function requireCmsEditor(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!canManageContent(user) || !user) redirect("/workspace");
  return user;
}

export async function loadDoc(moduleKey: DataModuleKey): Promise<Record<string, unknown>> {
  return (await getEditableContent(moduleKey)) as Record<string, unknown>;
}

export async function saveDoc(
  moduleKey: DataModuleKey,
  doc: Record<string, unknown>,
  userId: number,
  publish: boolean
) {
  await saveContent(moduleKey, doc, userId, publish);
  revalidatePath("/", "layout");
}

export async function removeArrayItem(opts: {
  moduleKey: ContentModuleKey;
  arrayKey: string;
  listPath: string;
  index: number;
  userId: number;
}) {
  const doc = await loadDoc(opts.moduleKey);
  const arr = Array.isArray(doc[opts.arrayKey]) ? [...(doc[opts.arrayKey] as unknown[])] : [];
  if (!Number.isInteger(opts.index) || opts.index < 0 || opts.index >= arr.length) {
    redirect(opts.listPath);
  }
  arr.splice(opts.index, 1);
  doc[opts.arrayKey] = arr;
  await saveDoc(opts.moduleKey, doc, opts.userId, true);
  redirect(`${opts.listPath}?saved=1`);
}

export async function upsertArrayItem(opts: {
  moduleKey: ContentModuleKey;
  arrayKey: string;
  listPath: string;
  editPath: string;
  indexRaw: string;
  item: Record<string, unknown> | null;
  publish: boolean;
  userId: number;
}) {
  const isNew = isNewIndex(opts.indexRaw);
  const index = isNew ? -1 : Number(opts.indexRaw);
  if (!opts.item) {
    redirect(`${opts.editPath}?${isNew ? "new=1" : `index=${index}`}&error=1`);
  }

  const doc = await loadDoc(opts.moduleKey);
  const arr = Array.isArray(doc[opts.arrayKey]) ? [...(doc[opts.arrayKey] as unknown[])] : [];
  if (isNew) {
    arr.push(opts.item);
  } else {
    if (!Number.isInteger(index) || index < 0 || index >= arr.length) redirect(opts.listPath);
    arr[index] = opts.item;
  }
  doc[opts.arrayKey] = arr;
  await saveDoc(opts.moduleKey, doc, opts.userId, opts.publish);
  redirect(`${opts.listPath}?saved=1`);
}
