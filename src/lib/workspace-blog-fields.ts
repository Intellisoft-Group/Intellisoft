import fs from "node:fs";
import path from "node:path";

export type BlogFaq = { question: string; answer: string };

const POSTS_DIR = path.join(process.cwd(), "content", "blog", "posts");

export function normalizeBlogFaqs(input: unknown): BlogFaq[] {
  if (!Array.isArray(input)) return [];
  const faqs: BlogFaq[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const question = String(row.question || row.q || "").trim().slice(0, 300);
    const answer = String(row.answer || row.a || "").trim().slice(0, 2000);
    if (!question || !answer) continue;
    faqs.push({ question, answer });
  }
  return faqs;
}

export function faqsFromForm(formData: FormData): BlogFaq[] {
  const questions = formData.getAll("faq_question").map((value) => String(value));
  const answers = formData.getAll("faq_answer").map((value) => String(value));
  return normalizeBlogFaqs(questions.map((question, index) => ({ question, answer: answers[index] || "" })));
}

export function readBlogPostFileExtras(slug: string): { faqs: BlogFaq[]; coverAlt: string } {
  const file = path.join(POSTS_DIR, `${slug}.json`);
  if (!slug || !fs.existsSync(file)) return { faqs: [], coverAlt: "" };
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as {
      faqs?: unknown;
      coverAlt?: unknown;
      cardImage?: { alt?: unknown };
      featuredImage?: { alt?: unknown };
    };
    const coverAlt = String(raw.coverAlt || raw.cardImage?.alt || raw.featuredImage?.alt || "").trim();
    return { faqs: normalizeBlogFaqs(raw.faqs), coverAlt };
  } catch {
    return { faqs: [], coverAlt: "" };
  }
}
