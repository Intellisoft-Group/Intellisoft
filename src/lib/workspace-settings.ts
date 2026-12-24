import { cache } from "react";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const SETTING_KEYS = [
  "company_notify_email",
  "enquiry_auto_reply",
  "blog_default_author",
  "workspace_banner",
  "maintenance_mode",
  "show_location_links",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export const SETTING_LABELS: Record<SettingKey, string> = {
  company_notify_email: "Enquiry notification email",
  enquiry_auto_reply: "Enquiry auto-reply",
  blog_default_author: "Default author name",
  workspace_banner: "Dashboard banner",
  maintenance_mode: "Maintenance mode",
  show_location_links: "Show location links",
};

export function settingEnabled(value: string | undefined): boolean {
  return ["true", "1", "yes", "on"].includes((value || "").toLowerCase());
}

export async function locationLinksVisible(): Promise<boolean> {
  return settingEnabled(await getSetting("show_location_links"));
}

export async function maintenanceModeOn(): Promise<boolean> {
  return settingEnabled(await getSetting("maintenance_mode"));
}

export const getSetting = cache(async function getSetting(key: string): Promise<string> {
  const db = getDb();
  if (!db) return "";
  try {
    const [row] = await db
      .select()
      .from(schema.workspaceSettings)
      .where(eq(schema.workspaceSettings.settingKey, key))
      .limit(1);
    return row?.settingValue || "";
  } catch {
    return "";
  }
});

export async function getAllSettings(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const key of SETTING_KEYS) out[key] = "";
  const db = getDb();
  if (!db) return out;
  try {
    const rows = await db.select().from(schema.workspaceSettings);
    for (const row of rows) {
      if (row.settingKey in out || SETTING_KEYS.includes(row.settingKey as SettingKey)) {
        out[row.settingKey] = row.settingValue || "";
      }
    }
  } catch {
    /* ignore */
  }
  return out;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db
    .insert(schema.workspaceSettings)
    .values({ settingKey: key, settingValue: value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: schema.workspaceSettings.settingKey,
      set: { settingValue: value, updatedAt: new Date() },
    });
}
