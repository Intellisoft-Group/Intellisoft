import { asBool, asRecord, asString, asStringArray, slugify } from "@/lib/cms-utils";

export function normalizeTestimonials(raw: unknown) {
  const doc = asRecord(raw);
  const list = Array.isArray(doc.testimonials) ? doc.testimonials : [];
  return {
    testimonials: list.map((item) => {
      const t = asRecord(item);
      return {
        author: asString(t.author),
        role: asString(t.role),
        quote: asString(t.quote),
      };
    }),
  };
}

export type ProjectItem = {
  id: string;
  brand: string;
  title: string;
  industry: string;
  website: string;
  summary: string;
  outcome: string;
  tags: string[];
  image: string;
  featured: boolean;
  stack: string[];
  architecture: string;
  features: string[];
  deliverables: string[];
};

export function emptyProject(): ProjectItem {
  return {
    id: "",
    brand: "",
    title: "",
    industry: "",
    website: "",
    summary: "",
    outcome: "",
    tags: [],
    image: "",
    featured: false,
    stack: [],
    architecture: "",
    features: [],
    deliverables: [],
  };
}

export function normalizeProjects(raw: unknown) {
  const doc = asRecord(raw);
  const list = Array.isArray(doc.projects) ? doc.projects : [];
  return {
    projects: list.map((item) => {
      const p = asRecord(item);
      return {
        id: asString(p.id),
        brand: asString(p.brand),
        title: asString(p.title),
        industry: asString(p.industry),
        website: asString(p.website),
        summary: asString(p.summary),
        outcome: asString(p.outcome),
        tags: asStringArray(p.tags),
        image: asString(p.image),
        featured: asBool(p.featured),
        stack: asStringArray(p.stack),
        architecture: asString(p.architecture),
        features: asStringArray(p.features),
        deliverables: asStringArray(p.deliverables),
      } satisfies ProjectItem;
    }),
  };
}

export type IndustryPoint = { title: string; text: string };

export type IndustryItem = {
  id: string;
  name: string;
  summary: string;
  lead: string;
  metaDescription: string;
  overview: string[];
  audiences: string[];
  capabilities: IndustryPoint[];
  focus: string[];
  challenges: string[];
  solutions: string[];
  approach: IndustryPoint[];
  outcomes: string[];
  services: string[];
  projects: string[];
  image: string;
};

export function industryPointLines(points: IndustryPoint[]): string[] {
  return points.map((point) => (point.text ? `${point.title}: ${point.text}` : point.title));
}

export function parseIndustryPoints(lines: string[]): IndustryPoint[] {
  return lines.map((line) => {
    const splitAt = line.indexOf(":");
    if (splitAt <= 0) return { title: line.trim(), text: "" };
    return { title: line.slice(0, splitAt).trim(), text: line.slice(splitAt + 1).trim() };
  });
}

function asIndustryPoints(value: unknown): IndustryPoint[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return parseIndustryPoints([item])[0];
      const row = asRecord(item);
      return { title: asString(row.title), text: asString(row.text) };
    })
    .filter((item) => item.title || item.text);
}

export function emptyIndustry(): IndustryItem {
  return {
    id: "",
    name: "",
    summary: "",
    lead: "",
    metaDescription: "",
    overview: [],
    audiences: [],
    capabilities: [],
    focus: [],
    challenges: [],
    solutions: [],
    approach: [],
    outcomes: [],
    services: [],
    projects: [],
    image: "",
  };
}

export function normalizeIndustries(raw: unknown) {
  const doc = asRecord(raw);
  const list = Array.isArray(doc.industries) ? doc.industries : [];
  return {
    industries: list.map((item) => {
      const i = asRecord(item);
      return {
        id: asString(i.id),
        name: asString(i.name),
        summary: asString(i.summary),
        lead: asString(i.lead),
        metaDescription: asString(i.metaDescription),
        overview: asStringArray(i.overview),
        audiences: asStringArray(i.audiences),
        capabilities: asIndustryPoints(i.capabilities),
        focus: asStringArray(i.focus),
        challenges: asStringArray(i.challenges),
        solutions: asStringArray(i.solutions),
        approach: asIndustryPoints(i.approach),
        outcomes: asStringArray(i.outcomes),
        services: asStringArray(i.services),
        projects: asStringArray(i.projects),
        image: asString(i.image),
      } satisfies IndustryItem;
    }),
  };
}

export type CareerOpening = { id: string; title: string; type: string; team: string };

export function emptyOpening(): CareerOpening {
  return { id: "", title: "", type: "Full-time", team: "" };
}

export function normalizeCareers(raw: unknown) {
  const doc = asRecord(raw);
  const list = Array.isArray(doc.openings) ? doc.openings : [];
  return {
    banner: asString(doc.banner),
    intro: asString(doc.intro),
    openings: list.map((item) => {
      const o = asRecord(item);
      return {
        id: asString(o.id),
        title: asString(o.title),
        type: asString(o.type, "Full-time"),
        team: asString(o.team),
      } satisfies CareerOpening;
    }),
  };
}

export function ensureId(id: string, name: string) {
  return id.trim() || slugify(name);
}
