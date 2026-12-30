import fs from "node:fs";
import path from "node:path";

export type ServiceFaq = { question: string; answer: string };
export type ServiceBullet = { title: string; text: string };
export type ServiceDeliverable = { deliverable: string; outcome: string };
export type ServiceProcessStep = { step: string; text: string; outcome?: string };
export type ServiceImages = {
  og_image?: string;
  card_webp?: string;
  card_jpg?: string;
  alt?: string;
};

export type ServicePage = {
  slug: string;
  practice?: string;
  practice_name?: string;
  name: string;
  meta_title: string;
  meta_description: string;
  h1: string;
  lead?: string;
  intro: string;
  audience?: string[];
  whats_included?: ServiceBullet[];
  deliverables?: ServiceDeliverable[];
  benefits?: ServiceBullet[];
  technologies?: string[];
  industries?: string[];
  process?: ServiceProcessStep[];
  faqs?: ServiceFaq[];
  related_services?: { slug: string; name: string; url?: string }[];
  cta?: {
    title?: string;
    heading?: string;
    text?: string;
    button?: string;
    href?: string;
    primary_url?: string;
    primary_label?: string;
  };
  images?: ServiceImages;
};

export type PracticePage = {
  slug: string;
  name: string;
  meta_title: string;
  meta_description: string;
  h1: string;
  lead?: string;
  intro: string;
  audience?: string[];
  services?: { slug: string; name: string; summary?: string }[];
  benefits?: ServiceBullet[];
  process?: ServiceProcessStep[];
  faqs?: ServiceFaq[];
  cta?: {
    title?: string;
    heading?: string;
    text?: string;
    button?: string;
    href?: string;
    primary_url?: string;
    primary_label?: string;
  };
  images?: ServiceImages;
};

export type ServicePagesPack = {
  shared_process?: { step: string; text: string }[];
  overview?: {
    meta_title?: string;
    meta_description?: string;
    h1?: string;
    intro?: string;
    images?: ServiceImages;
  };
  practices: PracticePage[];
  services: ServicePage[];
};

let cached: ServicePagesPack | null = null;

export function getServicePagesPack(): ServicePagesPack {
  if (cached && process.env.NODE_ENV === "production") return cached;
  const filePath = path.join(process.cwd(), "assets", "data", "intellisoft-service-pages.json");
  if (!fs.existsSync(filePath)) {
    cached = { practices: [], services: [] };
    return cached;
  }
  try {
    cached = JSON.parse(fs.readFileSync(filePath, "utf8")) as ServicePagesPack;
  } catch {
    cached = { practices: [], services: [] };
  }
  return cached;
}

export function findServiceOrPractice(slug: string): {
  kind: "service" | "practice";
  service?: ServicePage;
  practice?: PracticePage;
} | null {
  const pack = getServicePagesPack();
  const practice = pack.practices.find((p) => p.slug === slug);
  if (practice) return { kind: "practice", practice };
  const service = pack.services.find((s) => s.slug === slug);
  if (service) return { kind: "service", service };
  return null;
}
