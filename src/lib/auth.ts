import crypto from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export type UserRole = "super_admin" | "admin" | "editor" | "sales" | "support";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

const COOKIE_NAME = "intellisoft_ws_session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is not set.");
  }
  return "dev-only-change-this-session-secret-32chars";
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function normalizeRole(role: string): UserRole {
  const r = role.toLowerCase().trim();
  if (["administrator", "superadmin", "super-admin", "super_admin"].includes(r)) return "super_admin";
  if (r === "admin") return "admin";
  if (r === "editor" || r === "content" || r === "content_editor") return "editor";
  if (r === "support") return "support";
  return "sales";
}

/** Users & workspace settings — super_admin only. */
export function canManageUsers(user: SessionUser | null): boolean {
  return user !== null && user.role === "super_admin";
}

/** Admins can edit any writer profile. Every signed-in user can edit their own. */
export function canEditWriterProfile(user: SessionUser | null, targetId: number): boolean {
  if (!user || !Number.isInteger(targetId) || targetId <= 0) return false;
  if (user.id === targetId) return true;
  return user.role === "admin" || user.role === "super_admin";
}

/**
 * Inquiry pipeline — sales, support, admin, super_admin.
 * Editors do not see leads.
 */
export function canAccessInquiries(user: SessionUser | null): boolean {
  if (!user) return false;
  return user.role === "sales" || user.role === "support" || user.role === "admin" || user.role === "super_admin";
}

/**
 * CMS modules + blog categories/tags — editor, admin, super_admin.
 * Sales/support do not edit site CMS.
 */
export function canManageContent(user: SessionUser | null): boolean {
  if (!user) return false;
  return user.role === "editor" || user.role === "admin" || user.role === "super_admin";
}

/** Blog posts + media library — all staff roles. */
export function canWriteBlog(user: SessionUser | null): boolean {
  return user !== null;
}

function signToken(payload: string): string {
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  return payload;
}

export async function createSession(user: SessionUser): Promise<void> {
  const data = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
    "utf8"
  ).toString("base64url");
  const token = signToken(data);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const payloadB64 = verifyToken(raw);
  if (!payloadB64) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionUser & {
      exp?: number;
    };
    if (!parsed.id || !parsed.email || (parsed.exp && Date.now() > parsed.exp)) {
      return null;
    }
    const db = getDb();
    if (!db) return null;
    const rows = await db
      .select()
      .from(schema.workspaceUsers)
      .where(eq(schema.workspaceUsers.id, parsed.id))
      .limit(1);
    const user = rows[0];
    if (!user || !user.isActive || user.email !== parsed.email) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
    };
  } catch {
    return null;
  }
}

export class WorkspaceDatabaseError extends Error {
  constructor() {
    super("Workspace database is unavailable.");
    this.name = "WorkspaceDatabaseError";
  }
}

export async function authenticateUser(email: string, password: string): Promise<SessionUser | null> {
  const db = getDb();
  if (!db) throw new WorkspaceDatabaseError();
  try {
    const rows = await db
      .select()
      .from(schema.workspaceUsers)
      .where(eq(schema.workspaceUsers.email, email.toLowerCase().trim()))
      .limit(1);
    const user = rows[0];
    if (!user || !user.isActive) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return null;
    await db
      .update(schema.workspaceUsers)
      .set({ lastLoginAt: new Date() })
      .where(eq(schema.workspaceUsers.id, user.id));
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
    };
  } catch (error) {
    if (error instanceof WorkspaceDatabaseError) throw error;
    throw new WorkspaceDatabaseError();
  }
}

export function generatePublicCsrfToken(): string {
  const bucket = Math.floor(Date.now() / (1000 * 60 * 60)); // hourly bucket
  return crypto.createHmac("sha256", getSecret()).update(`public-csrf:${bucket}`).digest("hex");
}

export function verifyPublicCsrfToken(token: string): boolean {
  if (!token) return false;
  const nowBucket = Math.floor(Date.now() / (1000 * 60 * 60));
  for (const b of [nowBucket, nowBucket - 1]) {
    const expected = crypto.createHmac("sha256", getSecret()).update(`public-csrf:${b}`).digest("hex");
    if (safeEqual(token, expected)) {
      return true;
    }
  }
  return false;
}
