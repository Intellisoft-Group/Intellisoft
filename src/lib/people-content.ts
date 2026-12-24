export type Leader = {
  slug: string;
  name: string;
  title: string;
  portrait: string;
  initials: string;
  summary: string;
  paragraphs: string[];
  focus: string[];
};

export type LeadershipDoc = {
  title: string;
  lead: string;
  leaders: Leader[];
};

export type TeamMember = {
  name: string;
  title: string;
  department: string;
  initials: string;
  portrait: string;
  summary: string;
};

export type TeamDoc = {
  title: string;
  lead: string;
  members: TeamMember[];
};

export function emptyLeader(): Leader {
  return {
    slug: "",
    name: "",
    title: "",
    portrait: "",
    initials: "",
    summary: "",
    paragraphs: [""],
    focus: [""],
  };
}

export function emptyTeamMember(): TeamMember {
  return {
    name: "",
    title: "",
    department: "",
    initials: "",
    portrait: "",
    summary: "",
  };
}

export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function mapTeamMember(item: unknown): TeamMember {
  const m = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  return {
    name: String(m.name || ""),
    title: String(m.title || m.role || ""),
    department: String(m.department || ""),
    initials: String(m.initials || ""),
    portrait: String(m.portrait || ""),
    summary: String(m.summary || ""),
  };
}

export function normalizeLeadership(raw: unknown): LeadershipDoc {
  const doc = (raw && typeof raw === "object" ? raw : {}) as Partial<LeadershipDoc>;
  return {
    title: typeof doc.title === "string" ? doc.title : "Our Leadership",
    lead: typeof doc.lead === "string" ? doc.lead : "",
    leaders: Array.isArray(doc.leaders)
      ? doc.leaders.map((item) => {
          const l = (item && typeof item === "object" ? item : {}) as Partial<Leader>;
          return {
            slug: String(l.slug || ""),
            name: String(l.name || ""),
            title: String(l.title || ""),
            portrait: String(l.portrait || ""),
            initials: String(l.initials || ""),
            summary: String(l.summary || ""),
            paragraphs: Array.isArray(l.paragraphs) ? l.paragraphs.map(String) : [],
            focus: Array.isArray(l.focus) ? l.focus.map(String) : [],
          };
        })
      : [],
  };
}

export function normalizeTeam(raw: unknown): TeamDoc {
  const doc = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const title = typeof doc.title === "string" ? doc.title : "Our Team";
  const lead = typeof doc.lead === "string" ? doc.lead : "";

  if (Array.isArray(doc.members) && doc.members.length > 0) {
    return { title, lead, members: doc.members.map(mapTeamMember) };
  }

  // Legacy: departments → members so old content still opens in admin
  if (Array.isArray(doc.departments)) {
    return {
      title,
      lead,
      members: doc.departments.map((item) => {
        const d = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
        return {
          name: String(d.name || ""),
          title: String(d.role || d.title || ""),
          department: String(d.name || ""),
          initials: String(d.initials || ""),
          portrait: String(d.portrait || ""),
          summary: "",
        };
      }),
    };
  }

  return { title, lead, members: [] };
}

export function reorderByIndex<T>(items: T[], order: number[]): T[] | null {
  if (order.length !== items.length) return null;
  const seen = new Set<number>();
  for (const index of order) {
    if (!Number.isInteger(index) || index < 0 || index >= items.length || seen.has(index)) {
      return null;
    }
    seen.add(index);
  }
  return order.map((index) => items[index]);
}

export function parseOrder(raw: string, length: number): number[] | null {
  const order = raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map(Number);
  if (order.length !== length) return null;
  return reorderByIndex(
    Array.from({ length }, (_, index) => index),
    order
  );
}
