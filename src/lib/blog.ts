import sanitizeHtml from "sanitize-html";

export function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
  return s || "post";
}

export function purifyBlogHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "figure",
      "figcaption",
      "picture",
      "source",
      "iframe",
      "pre",
      "code",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ["src", "alt", "title", "width", "height", "loading", "decoding", "fetchpriority"],
      source: ["srcset", "type", "media"],
      a: ["href", "name", "target", "rel"],
      h2: ["id"],
      h3: ["id"],
      figure: ["class"],
      iframe: ["src", "width", "height", "allowfullscreen", "frameborder"],
      code: ["class"],
      ol: ["start", "type", "reversed"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
}

export function computeReadingTime(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return 1;
  const words = text.split(" ").length;
  return Math.max(1, Math.ceil(words / 220));
}

export interface TocItem {
  level: "h2" | "h3";
  id: string;
  label: string;
}

/** Decode HTML entities left in extracted FAQ text so React renders readable copy. */
export function decodeHtmlEntities(input: string): string {
  return String(input)
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/gi, "&");
}

/** Remove the inline FAQ block from body HTML when structured faqs are rendered separately. */
export function stripLeadingH1(html: string): string {
  return html.replace(/^\s*<h1\b[^>]*>[\s\S]*?<\/h1>/i, "").trim();
}

export function stripInlineFaqSection(html: string): string {
  return html
    .replace(
      /<h2([^>]*)>\s*Frequently asked questions\s*<\/h2>\s*(?:(?!<h2\b)[\s\S])*/i,
      ""
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function injectTocAndAnchors(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const out = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tagRaw: string, attrs: string, inner: string) => {
    const level = tagRaw.toLowerCase() as "h2" | "h3";
    const label = inner.replace(/<[^>]+>/g, "").trim();
    if (!label) return match;
    const base = slugify(label);
    let id = base;
    let n = 2;
    while (used.has(id)) {
      id = `${base}-${n++}`;
    }
    used.add(id);
    toc.push({ level, id, label });
    if (/\bid\s*=/i.test(attrs)) return match;
    return `<${level}${attrs} id="${id}">${inner}</${level}>`;
  });
  return { html: out, toc };
}
