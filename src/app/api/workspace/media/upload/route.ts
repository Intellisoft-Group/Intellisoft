import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { getDb, schema } from "@/db";
import { canWriteBlog, getSessionUser } from "@/lib/auth";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "No file uploaded." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "File must be under 5 MB." }, { status: 422 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json({ ok: false, error: "Allowed types: JPG, PNG, WebP, GIF, PDF." }, { status: 422 });
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });

  const buf = Buffer.from(await file.arrayBuffer());
  const prefix = `${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(8).toString("hex")}`;

  let storedName = "";
  let outBuf: Buffer = buf;
  let finalMime = file.type;

  if (file.type.startsWith("image/") && file.type !== "image/gif") {
    storedName = `${prefix}.webp`;
    try {
      outBuf = await sharp(buf).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    } catch {
      return NextResponse.json({ ok: false, error: "That image could not be processed." }, { status: 422 });
    }
    finalMime = "image/webp";
  } else {
    const ext = file.type === "application/pdf" ? "pdf" : "gif";
    storedName = `${prefix}.${ext}`;
  }

  fs.writeFileSync(path.join(uploadsDir, storedName), outBuf);
  const publicUrl = `/uploads/${storedName}`;

  const db = getDb();
  let id = 0;
  if (db) {
    try {
      const [row] = await db
        .insert(schema.workspaceMediaAssets)
        .values({
          originalName: file.name.slice(0, 255),
          storedName,
          relativePath: publicUrl,
          mimeType: finalMime,
          byteSize: outBuf.length,
          uploadedBy: user!.id,
        })
        .returning({ id: schema.workspaceMediaAssets.id });
      id = row.id;
    } catch {
      fs.rmSync(path.join(uploadsDir, storedName), { force: true });
      return NextResponse.json({ ok: false, error: "The file could not be saved to the media library." }, { status: 503 });
    }
  }

  return NextResponse.json({ ok: true, id, location: publicUrl, path: publicUrl });
}
