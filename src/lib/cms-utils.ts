/** Pure helpers safe for Client Components (no next/cache or server imports). */

export function formLines(formData: FormData, key: string): string[] {
  return formData
    .getAll(`${key}[]`)
    .map((v) => String(v).trim())
    .filter(Boolean);
}

export function isNewIndex(raw: string): boolean {
  return raw === "new" || raw === "";
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}

export function asBool(v: unknown): boolean {
  return v === true || v === "on" || v === "true";
}
