import fs from "fs";
import path from "path";
import { mediaUrl } from "@/lib/public-media";

/** Return media URL only when the local public file exists (remote URLs pass through). Server-only. */
export function existingMediaUrl(src?: string | null): string {
  if (!src) return "";
  const s = src.trim();
  if (!s) return "";
  if (/^(https?:|data:|mailto:|tel:|#)/i.test(s)) return s;

  const relative = s.replace(/^\/+/, "");
  const cwd = process.cwd();
  const candidates = [path.join(cwd, "public", relative), path.join(cwd, relative)];
  for (const abs of candidates) {
    try {
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return mediaUrl(relative);
    } catch {
      /* continue */
    }
  }
  return "";
}
