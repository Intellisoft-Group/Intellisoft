import fs from "node:fs";
import path from "node:path";
import { isAllowedMediaDeletePath } from "@/lib/media-delete";
import { siteImageFolder } from "@/lib/workspace-media";

export type MediaDetail = {
  relativePath: string;
  fileName: string;
  folder: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  modifiedAt: string | null;
  exists: boolean;
  publicUrl: string;
};

function normalizeWebPath(input: string): string {
  return input.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\0/g, "").trim();
}

function mimeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".svg":
      return "image/svg+xml";
    case ".pdf":
      return "application/pdf";
    default:
      return "image/jpeg";
  }
}

function resolveExistingFile(relativePath: string): string | null {
  const p = normalizeWebPath(relativePath);
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, "public", p),
    path.join(cwd, p),
  ];
  for (const abs of candidates) {
    try {
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
    } catch {
      /* continue */
    }
  }
  return null;
}

export function getMediaDetail(rawPath: string): MediaDetail | null {
  const relativePath = normalizeWebPath(rawPath);
  if (!relativePath || relativePath.includes("..")) return null;
  if (!isAllowedMediaDeletePath(relativePath)) return null;

  const abs = resolveExistingFile(relativePath);
  const fileName = path.basename(relativePath);
  const ext = path.extname(fileName);
  const folder = relativePath.startsWith("uploads/")
    ? "uploads"
    : siteImageFolder(relativePath);

  if (!abs) {
    return {
      relativePath,
      fileName,
      folder,
      mimeType: mimeForExt(ext),
      byteSize: 0,
      width: null,
      height: null,
      modifiedAt: null,
      exists: false,
      publicUrl: `/${relativePath}`,
    };
  }

  const stat = fs.statSync(abs);
  return {
    relativePath,
    fileName,
    folder,
    mimeType: mimeForExt(ext),
    byteSize: stat.size,
    width: null,
    height: null,
    modifiedAt: stat.mtime.toISOString(),
    exists: true,
    publicUrl: `/${relativePath}`,
  };
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatFolderLabel(folder: string): string {
  if (folder === "root") return "Root";
  if (folder === "other") return "Other";
  if (folder === "uploads") return "Uploads";
  return folder
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
