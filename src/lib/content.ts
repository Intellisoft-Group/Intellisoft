import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { DATA_MODULES, type DataModuleKey } from "./modules";

export const APP_URL = (process.env.APP_URL || "https://www.intellisoft.in").replace(/\/+$/, "");

export function absUrl(p = ""): string {
  const clean = p.replace(/^\/+/, "");
  return clean === "" ? `${APP_URL}/` : `${APP_URL}/${clean}`;
}

function readJsonFallback<T>(moduleKey: string): T {
  const dataDir = path.join(process.cwd(), "assets", "data");
  const filePath = path.join(dataDir, `${moduleKey}.json`);
  if (!fs.existsSync(filePath)) return {} as T;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return {} as T;
  }
}

export const getContent = cache(async function getContent<T = Record<string, unknown>>(
  moduleKey: DataModuleKey
): Promise<T> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(schema.workspaceContentDocuments)
        .where(eq(schema.workspaceContentDocuments.moduleKey, moduleKey))
        .limit(1);
      if (rows[0]?.payload && rows[0].publishedAt) {
        return rows[0].payload as T;
      }
    } catch {
      // Fall back to assets/data/*.json when PostgreSQL is offline
    }
  }
  return readJsonFallback<T>(moduleKey);
});

function draftFilePath(moduleKey: string): string {
  return path.join(process.cwd(), "content", "drafts", `${moduleKey}.json`);
}

function readDraftContent<T>(moduleKey: string): T | null {
  const filePath = draftFilePath(moduleKey);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

/** Admin editors see an unpublished draft when one exists. Public pages keep using getContent(). */
export async function getEditableContent<T = Record<string, unknown>>(
  moduleKey: DataModuleKey
): Promise<T> {
  const draft = readDraftContent<T>(moduleKey);
  if (draft) return draft;
  return getContent<T>(moduleKey);
}

export async function saveContent(
  moduleKey: DataModuleKey,
  payload: Record<string, unknown>,
  userId: number | null,
  publish: boolean
): Promise<void> {
  const title = DATA_MODULES[moduleKey];
  const now = new Date();

  if (!publish) {
    const draftDir = path.join(process.cwd(), "content", "drafts");
    fs.mkdirSync(draftDir, { recursive: true });
    fs.writeFileSync(draftFilePath(moduleKey), JSON.stringify(payload, null, 2) + "\n", "utf8");
    return;
  }

  const db = getDb();
  if (db) {
    await db
      .insert(schema.workspaceContentDocuments)
      .values({
        moduleKey,
        title,
        payload,
        publishedAt: now,
        updatedBy: userId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: schema.workspaceContentDocuments.moduleKey,
        set: {
          title,
          payload,
          publishedAt: now,
          updatedBy: userId,
          updatedAt: now,
        },
      });
  }

  const json = JSON.stringify(payload, null, 2) + "\n";
  for (const dir of [
    path.join(process.cwd(), "assets", "data"),
    path.join(process.cwd(), "public", "assets", "data"),
  ]) {
    if (fs.existsSync(dir)) {
      fs.writeFileSync(path.join(dir, `${moduleKey}.json`), json, "utf8");
    }
  }

  const draftPath = draftFilePath(moduleKey);
  if (fs.existsSync(draftPath)) fs.unlinkSync(draftPath);
}

export async function syncAllFromJson(userId: number | null): Promise<number> {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is not configured.");
  let count = 0;
  for (const moduleKey of Object.keys(DATA_MODULES) as DataModuleKey[]) {
    const payload = readJsonFallback<Record<string, unknown>>(moduleKey);
    if (Object.keys(payload).length === 0) continue;
    await saveContent(moduleKey, payload, userId, true);
    count++;
  }
  return count;
}
