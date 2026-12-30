import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { getDb, schema } from "./index";
import { DATA_MODULES } from "../lib/modules";
import { importFileBlogPostsIntoWorkspace } from "../lib/workspace-blog-import";

async function seed() {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is not set. Set it in .env before running db:seed.");
  }

  // 1) Initial Super Admin
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@intellisoft.in").toLowerCase();
  const adminName = process.env.ADMIN_NAME || "Administrator";
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD is not set. Set it in .env before running db:seed.");
  }
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await db
    .insert(schema.workspaceUsers)
    .values({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "super_admin",
      isActive: true,
    })
    .onConflictDoNothing({ target: schema.workspaceUsers.email });

  // 2) Default blog categories
  const defaultCats = [
    { name: "Company News", slug: "company-news" },
    { name: "Technology", slug: "technology" },
    { name: "Product Updates", slug: "product-updates" },
  ];
  for (const cat of defaultCats) {
    await db
      .insert(schema.workspaceBlogCategories)
      .values(cat)
      .onConflictDoNothing({ target: schema.workspaceBlogCategories.slug });
  }

  // 3) Import all JSON content modules from assets/data/*.json
  const dataDir = path.join(process.cwd(), "assets", "data");
  for (const [moduleKey, title] of Object.entries(DATA_MODULES)) {
    const filePath = path.join(dataDir, `${moduleKey}.json`);
    if (!fs.existsSync(filePath)) continue;
    const payload = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>;
    await db
      .insert(schema.workspaceContentDocuments)
      .values({
        moduleKey,
        title,
        payload,
        publishedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.workspaceContentDocuments.moduleKey,
        set: { title, payload, publishedAt: new Date(), updatedAt: new Date() },
      });
  }

  const importedPosts = await importFileBlogPostsIntoWorkspace();
  console.log(
    `Seed complete: super admin, default blog categories, content modules, and ${importedPosts} blog posts synced to PostgreSQL.`
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
