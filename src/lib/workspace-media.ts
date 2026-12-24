import fs from "node:fs";
import path from "node:path";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { MediaItem } from "@/components/workspace/MediaPicker";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"]);

function pathId(relativePath: string): number {
  let h = 0;
  for (let i = 0; i < relativePath.length; i++) {
    h = (Math.imul(31, h) + relativePath.charCodeAt(i)) | 0;
  }
  return h === 0 ? -1 : -Math.abs(h);
}

function mimeForExt(ext: string): string {
  switch (ext) {
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".svg":
      return "image/svg+xml";
    default:
      return "image/jpeg";
  }
}

function walkImages(absDir: string, webPrefix: string, out: MediaItem[]) {
  if (!fs.existsSync(absDir)) return;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      walkImages(abs, `${webPrefix}/${entry.name}`, out);
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    const relativePath = `${webPrefix}/${entry.name}`.replace(/\\/g, "/");
    out.push({
      id: pathId(relativePath),
      relativePath,
      originalName: entry.name,
      mimeType: mimeForExt(ext),
    });
  }
}

/** Folder under assets/images (e.g. clients, leadership) or "root" for files in the root. */
export function siteImageFolder(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\//, "");
  const prefix = "assets/images/";
  if (!normalized.startsWith(prefix)) return "other";
  const rest = normalized.slice(prefix.length);
  const slash = rest.indexOf("/");
  if (slash <= 0) return "root";
  return rest.slice(0, slash);
}

export function groupSiteImagesByFolder(items: MediaItem[]): { folder: string; count: number; items: MediaItem[] }[] {
  const map = new Map<string, MediaItem[]>();
  for (const item of items) {
    const folder = siteImageFolder(item.relativePath);
    const list = map.get(folder) || [];
    list.push(item);
    map.set(folder, list);
  }
  return [...map.entries()]
    .map(([folder, folderItems]) => ({
      folder,
      count: folderItems.length,
      items: folderItems,
    }))
    .sort((a, b) => a.folder.localeCompare(b.folder));
}

/** Existing website images under public/assets/images (and assets/images fallback). */
export function listSiteImages(limit = 400): MediaItem[] {
  const collected: MediaItem[] = [];
  const publicImages = path.join(process.cwd(), "public", "assets", "images");
  const sourceImages = path.join(process.cwd(), "assets", "images");

  walkImages(publicImages, "assets/images", collected);

  // Include source-tree images not yet copied into public (dedupe by path)
  if (fs.existsSync(sourceImages)) {
    const seen = new Set(collected.map((m) => m.relativePath));
    const extra: MediaItem[] = [];
    walkImages(sourceImages, "assets/images", extra);
    for (const item of extra) {
      if (!seen.has(item.relativePath)) collected.push(item);
    }
  }

  collected.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  return collected.slice(0, limit);
}

export async function listUploadedImages(limit = 80): Promise<MediaItem[]> {
  const db = getDb();
  if (!db) return [];
  try {
    const rows = await db
      .select({
        id: schema.workspaceMediaAssets.id,
        relativePath: schema.workspaceMediaAssets.relativePath,
        originalName: schema.workspaceMediaAssets.originalName,
        mimeType: schema.workspaceMediaAssets.mimeType,
      })
      .from(schema.workspaceMediaAssets)
      .orderBy(desc(schema.workspaceMediaAssets.createdAt))
      .limit(limit);
    return rows.filter((m) => !m.mimeType || m.mimeType.startsWith("image/") || m.mimeType === "image/svg+xml");
  } catch {
    return [];
  }
}

/** Site images + admin uploads for pickers (Leadership, Projects, etc.). */
export async function listWorkspaceImages(limit = 200): Promise<MediaItem[]> {
  const [uploads, site] = await Promise.all([listUploadedImages(80), Promise.resolve(listSiteImages(limit))]);
  const seen = new Set(uploads.map((m) => m.relativePath.replace(/^\//, "")));
  const merged = [...uploads];
  for (const item of site) {
    const key = item.relativePath.replace(/^\//, "");
    if (seen.has(key)) continue;
    merged.push(item);
  }
  return merged.slice(0, limit);
}
