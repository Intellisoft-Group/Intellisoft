import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { canManageContent, canWriteBlog, getSessionUser } from "@/lib/auth";
import { permanentlyDeleteMediaPaths } from "@/lib/media-delete";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!canWriteBlog(user)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
  }

  let body: { paths?: unknown };
  try {
    body = (await req.json()) as { paths?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const paths = Array.isArray(body.paths)
    ? body.paths.map((p) => String(p || "").trim()).filter(Boolean)
    : [];

  if (!paths.length) {
    return NextResponse.json({ ok: false, error: "No files selected." }, { status: 400 });
  }
  if (paths.length > 100) {
    return NextResponse.json({ ok: false, error: "Select up to 100 files at a time." }, { status: 422 });
  }

  const deletesSiteImage = paths.some((item) => item.replace(/^\/+/, "").startsWith("assets/images/"));
  if (deletesSiteImage && !canManageContent(user)) {
    return NextResponse.json({ ok: false, error: "Only content editors can delete website images." }, { status: 403 });
  }

  const result = await permanentlyDeleteMediaPaths(paths);
  revalidatePath("/workspace/media");
  revalidatePath("/", "layout");

  return NextResponse.json({
    ok: true,
    deleted: result.deleted.length,
    failed: result.failed,
  });
}
