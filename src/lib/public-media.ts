/** Normalize CMS/relative media paths to site-root absolute URLs. */
export function mediaUrl(src?: string | null): string {
  if (!src) return "";
  const s = src.trim();
  if (!s) return "";
  if (/^(https?:|data:|mailto:|tel:|#)/i.test(s)) return s;
  if (s.startsWith("/")) return s;
  return `/${s.replace(/^\/+/, "")}`;
}

export function cleanHref(href?: string | null): string {
  if (!href) return "/";
  if (/^(https?:|mailto:|tel:|#)/i.test(href)) return href;
  const clean = href.replace(/^\/+/, "").replace(/\.html$/i, "").replace(/\/+$/, "");
  if (!clean || clean === "index") return "/";
  return `/${clean}`;
}
