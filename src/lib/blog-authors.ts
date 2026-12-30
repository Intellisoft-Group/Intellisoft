import fs from "fs";
import path from "path";
import { slugify } from "@/lib/blog";

export type BlogAuthorProfile = {
  slug: string;
  name: string;
  title: string;
  bio: string;
  photo: string;
  active: boolean;
};

const ROOT = process.cwd();
const AUTHORS_DIR = path.join(ROOT, "content", "blog", "authors");

export const TEAM_AUTHOR_SLUG = "intellisoft-team";
export const TEAM_AUTHOR_NAME = "Intellisoft Team";

const RESERVED_SLUGS = new Set(["author", "writer", "category", "feed", "page", "tag", "tags"]);

export function writerPublicPath(slug: string): string {
  return `/blog/writer/${slug}/`;
}

export function authorsDir(): string {
  return AUTHORS_DIR;
}

export function safeAuthorSlug(value?: string | null): string {
  const slug = String(value || "")
    .trim()
    .toLowerCase();
  if (!slug || slug.length > 140) return "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return "";
  if (RESERVED_SLUGS.has(slug)) return "";
  return slug;
}

export function authorSlugFromName(name: string, requested?: string | null): string {
  const requestedRaw = String(requested || "").trim();
  if (requestedRaw) {
    const fromRequest = safeAuthorSlug(slugify(requestedRaw));
    if (fromRequest) return fromRequest;
  }
  const fromName = safeAuthorSlug(slugify(name));
  return fromName && fromName !== "post" ? fromName : "writer";
}

export function safeAuthorPhoto(value?: string | null): string {
  let pathValue = String(value || "").trim();
  if (!pathValue || pathValue.includes("..") || pathValue.includes("\\") || pathValue.includes('"')) return "";
  if (/^https?:\/\//i.test(pathValue)) {
    return /[\s"'<>]/.test(pathValue) ? "" : pathValue;
  }
  if (!pathValue.startsWith("/")) pathValue = `/${pathValue.replace(/^\/+/, "")}`;
  if (pathValue.startsWith("//")) return "";
  return pathValue;
}

function readJson<T>(file: string): T | null {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export function authorFilePath(slug: string): string {
  return path.join(AUTHORS_DIR, `${slug}.json`);
}

export function teamAuthorProfile(): BlogAuthorProfile {
  return {
    slug: TEAM_AUTHOR_SLUG,
    name: TEAM_AUTHOR_NAME,
    title: "Editorial team",
    bio: "The Intellisoft team writes practical guides on websites, software, cloud, and digital operations for organisations.",
    photo: "",
    active: true,
  };
}

export function publicAuthorSlug(post: { authorSlug?: string | null; author?: string | null }): string {
  const linked = safeAuthorSlug(post.authorSlug);
  if (linked) return linked;
  const name = String(post.author || TEAM_AUTHOR_NAME).trim();
  return !name || name === TEAM_AUTHOR_NAME ? TEAM_AUTHOR_SLUG : "";
}

export function getBlogAuthor(slug: string): BlogAuthorProfile | null {
  const safe = safeAuthorSlug(slug);
  if (safe === TEAM_AUTHOR_SLUG) {
    const raw = readJson<Partial<BlogAuthorProfile>>(authorFilePath(safe));
    if (!raw) return teamAuthorProfile();
    if (raw.active === false) return null;
    return {
      slug: safe,
      name: String(raw.name || TEAM_AUTHOR_NAME).trim() || TEAM_AUTHOR_NAME,
      title: String(raw.title || "").trim(),
      bio: String(raw.bio || "").trim(),
      photo: safeAuthorPhoto(raw.photo),
      active: true,
    };
  }
  if (!safe) return null;
  const raw = readJson<Partial<BlogAuthorProfile>>(authorFilePath(safe));
  if (!raw || raw.active === false) return null;
  const name = String(raw.name || "").trim();
  if (!name) return null;
  return {
    slug: safe,
    name,
    title: String(raw.title || "").trim(),
    bio: String(raw.bio || "").trim(),
    photo: safeAuthorPhoto(raw.photo),
    active: true,
  };
}

export function listBlogAuthors(): BlogAuthorProfile[] {
  const authors = fs.existsSync(AUTHORS_DIR)
    ? fs
        .readdirSync(AUTHORS_DIR)
        .filter((file) => file.endsWith(".json"))
        .map((file) => getBlogAuthor(file.replace(/\.json$/, "")))
        .filter((author): author is BlogAuthorProfile => Boolean(author))
    : [];
  if (!authors.some((author) => author.slug === TEAM_AUTHOR_SLUG)) {
    const team = getBlogAuthor(TEAM_AUTHOR_SLUG);
    if (team) authors.push(team);
  }
  return authors.sort((a, b) => a.name.localeCompare(b.name));
}

export function writeBlogAuthorFile(profile: BlogAuthorProfile): void {
  const slug = safeAuthorSlug(profile.slug);
  if (!slug) return;
  fs.mkdirSync(AUTHORS_DIR, { recursive: true });
  const payload: BlogAuthorProfile = {
    slug,
    name: profile.name.trim(),
    title: profile.title.trim(),
    bio: profile.bio.trim(),
    photo: safeAuthorPhoto(profile.photo),
    active: profile.active !== false,
  };
  fs.writeFileSync(authorFilePath(slug), JSON.stringify(payload, null, 2) + "\n", "utf8");
}

export function removeBlogAuthorFile(slug: string): void {
  const safe = safeAuthorSlug(slug);
  if (!safe) return;
  const file = authorFilePath(safe);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

export function clipPublicText(text: string, max: number): string {
  const raw = text.replace(/\s+/g, " ").trim();
  if (raw.length <= max) return raw;
  const cut = raw.slice(0, Math.max(1, max - 1));
  const at = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf(","), cut.lastIndexOf("."));
  const base = (at > Math.floor(max * 0.5) ? cut.slice(0, at) : cut).replace(/[.,;:–—-]+$/, "").trim();
  return `${base}…`.slice(0, max);
}
