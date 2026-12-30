import fs from "node:fs";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";

function normalizeWebPath(input: string): string {
  return input.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\0/g, "").trim();
}

/** Only allow deleting under assets/images or uploads. */
export function isAllowedMediaDeletePath(relativePath: string): boolean {
  const p = normalizeWebPath(relativePath);
  if (!p || p.includes("..")) return false;
  return p.startsWith("assets/images/") || p.startsWith("uploads/");
}

function candidateDiskPaths(relativePath: string): string[] {
  const p = normalizeWebPath(relativePath);
  const cwd = process.cwd();
  if (p.startsWith("uploads/")) {
    return [path.join(cwd, "public", p), path.join(cwd, p)];
  }
  if (p.startsWith("assets/images/")) {
    return [path.join(cwd, "public", p), path.join(cwd, p)];
  }
  return [];
}

function unlinkQuiet(absPath: string): boolean {
  try {
    if (!fs.existsSync(absPath)) return false;
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return false;
    fs.unlinkSync(absPath);
    return true;
  } catch {
    return false;
  }
}

export async function permanentlyDeleteMediaPaths(paths: string[]): Promise<{
  deleted: string[];
  failed: string[];
}> {
  const deleted: string[] = [];
  const failed: string[] = [];
  const db = getDb();
  const unique = [...new Set(paths.map(normalizeWebPath).filter(Boolean))];
  const dbPathVariants = new Set<string>();

  for (const webPath of unique) {
    if (!isAllowedMediaDeletePath(webPath)) {
      failed.push(webPath);
      continue;
    }

    let removedAny = false;
    for (const abs of candidateDiskPaths(webPath)) {
      if (unlinkQuiet(abs)) removedAny = true;
    }

    dbPathVariants.add(webPath);
    dbPathVariants.add(`/${webPath}`);

    if (removedAny || webPath.startsWith("uploads/")) {
      deleted.push(webPath);
    } else {
      // Already missing on disk — treat as cleaned so UI refreshes cleanly
      deleted.push(webPath);
    }
  }

  if (db && dbPathVariants.size) {
    try {
      await db
        .delete(schema.workspaceMediaAssets)
        .where(inArray(schema.workspaceMediaAssets.relativePath, [...dbPathVariants]));
    } catch {
      // ignore DB errors; files are already removed from disk
    }
  }

  return { deleted, failed };
}
