import { and, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  TEAM_AUTHOR_SLUG,
  authorSlugFromName,
  removeBlogAuthorFile,
  safeAuthorPhoto,
  safeAuthorSlug,
  writeBlogAuthorFile,
} from "@/lib/blog-authors";

export type PublishedWriterProfile = {
  name: string;
  slug: string;
  photo: string;
  title: string;
  bio: string;
};

async function slugTaken(slug: string, userId: number): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const [row] = await db
    .select({ id: schema.workspaceUsers.id })
    .from(schema.workspaceUsers)
    .where(and(eq(schema.workspaceUsers.profileSlug, slug), ne(schema.workspaceUsers.id, userId)))
    .limit(1);
  return Boolean(row);
}

export async function uniqueAuthorSlug(userId: number, name: string, requested?: string | null): Promise<string> {
  const requestedBase = authorSlugFromName(name, requested);
  const base = requestedBase === TEAM_AUTHOR_SLUG ? `${TEAM_AUTHOR_SLUG}-writer` : requestedBase;
  if (!(await slugTaken(base, userId))) return base;
  for (let n = 2; n < 50; n++) {
    const next = `${base}-${n}`.slice(0, 140);
    if (!(await slugTaken(next, userId))) return next;
  }
  return `${base}-${userId}`.slice(0, 140);
}

async function refreshAuthorPosts(userId: number): Promise<void> {
  const db = getDb();
  if (!db) return;
  const posts = await db
    .select({ id: schema.workspaceBlogPosts.id })
    .from(schema.workspaceBlogPosts)
    .where(eq(schema.workspaceBlogPosts.authorId, userId));
  const { syncWorkspacePostToFiles } = await import("@/lib/workspace-blog-sync");
  for (const post of posts) {
    await syncWorkspacePostToFiles(post.id);
  }
}

/** Write the public author file. Optionally create a slug and refresh that writer's posts. */
export async function publishWriterPublicProfile(
  userId: number,
  options?: { createIfMissing?: boolean; refreshPosts?: boolean }
): Promise<PublishedWriterProfile | null> {
  const db = getDb();
  if (!db || !Number.isInteger(userId) || userId <= 0) return null;

  const [user] = await db
    .select({
      id: schema.workspaceUsers.id,
      name: schema.workspaceUsers.name,
      isActive: schema.workspaceUsers.isActive,
      profileSlug: schema.workspaceUsers.profileSlug,
      profilePhoto: schema.workspaceUsers.profilePhoto,
      profileTitle: schema.workspaceUsers.profileTitle,
      profileBio: schema.workspaceUsers.profileBio,
    })
    .from(schema.workspaceUsers)
    .where(eq(schema.workspaceUsers.id, userId))
    .limit(1);

  if (!user) return null;

  const previousSlug = safeAuthorSlug(user.profileSlug);

  if (!user.isActive) {
    if (previousSlug) removeBlogAuthorFile(previousSlug);
    if (options?.refreshPosts) await refreshAuthorPosts(userId);
    return null;
  }

  let slug = previousSlug;
  if (!slug) {
    if (!options?.createIfMissing) return null;
    slug = await uniqueAuthorSlug(userId, user.name);
    await db
      .update(schema.workspaceUsers)
      .set({ profileSlug: slug, updatedAt: new Date() })
      .where(eq(schema.workspaceUsers.id, userId));
  }

  const profile: PublishedWriterProfile = {
    name: user.name.trim() || "Writer",
    slug,
    photo: safeAuthorPhoto(user.profilePhoto),
    title: String(user.profileTitle || "").trim(),
    bio: String(user.profileBio || "").trim(),
  };

  writeBlogAuthorFile({
    ...profile,
    active: true,
  });

  if (previousSlug && previousSlug !== slug) {
    removeBlogAuthorFile(previousSlug);
  }

  if (options?.refreshPosts) {
    await refreshAuthorPosts(userId);
  }

  return profile;
}
