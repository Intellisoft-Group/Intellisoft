"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BlogRichEditor } from "@/components/workspace/BlogRichEditor";
import { MediaPicker, type MediaItem, uploadWorkspaceImage } from "@/components/workspace/MediaPicker";

type Category = { id: number; name: string };
type Tag = { id: number; name: string };
type FaqRow = { question: string; answer: string };

type Post = {
  id?: number;
  title?: string;
  slug?: string;
  excerpt?: string | null;
  bodyHtml?: string;
  status?: string;
  isFeatured?: boolean;
  categoryId?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  coverPath?: string | null;
  coverAlt?: string | null;
  coverMediaId?: number | null;
  faqs?: FaqRow[];
  publishedAt?: string;
};

const SEO_TITLE_LIMIT = 255;
const SEO_DESCRIPTION_LIMIT = 155;

function resolveStatusDefault(post: Post | null): string {
  if (!post) return "draft";
  if (post.status === "draft") return "draft";
  if (post.publishedAt) {
    const t = new Date(post.publishedAt).getTime();
    if (Number.isFinite(t) && t > Date.now()) return "scheduled";
  }
  return "published";
}

function previewSlug(title: string, slug: string): string {
  const source = (slug || title).trim().toLowerCase();
  const clean = source
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "post-slug";
}

function initialFaqs(post: Post | null): FaqRow[] {
  const rows = (post?.faqs || []).map((faq) => ({
    question: faq.question || "",
    answer: faq.answer || "",
  }));
  return rows.length ? rows : [{ question: "", answer: "" }];
}

export function BlogEditorForm({
  action,
  post,
  categories,
  tags,
  selectedTagIds,
  media,
  authorName,
  authorNote,
  authorProfileHref,
}: {
  action: (formData: FormData) => void | Promise<void>;
  post: Post | null;
  categories: Category[];
  tags: Tag[];
  selectedTagIds: number[];
  media: MediaItem[];
  authorName: string;
  authorNote: string;
  authorProfileHref?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [postId, setPostId] = useState(post?.id || 0);
  const [autosaveMsg, setAutosaveMsg] = useState("");
  const [formError, setFormError] = useState("");
  const [title, setTitle] = useState(post?.title || "");
  const [slug, setSlug] = useState(post?.slug || "");
  const [coverAlt, setCoverAlt] = useState(post?.coverAlt || "");
  const [excerpt, setExcerpt] = useState(post?.excerpt || "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription || "");
  const [faqs, setFaqs] = useState<FaqRow[]>(() => initialFaqs(post));
  const slugPreview = useMemo(() => previewSlug(title, slug), [title, slug]);
  const searchTitle = seoTitle.trim() || title.trim() || "Post title";
  const searchDescription = seoDescription.trim() || excerpt.trim() || "Meta description will appear here.";
  const titleOver = seoTitle.length > SEO_TITLE_LIMIT;
  const descriptionOver = seoDescription.length > SEO_DESCRIPTION_LIMIT;

  const onUploadImage = async () => {
    return new Promise<string | null>((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/jpeg,image/png,image/webp,image/gif";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        resolve(await uploadWorkspaceImage(file));
      };
      input.click();
    });
  };

  const updateFaq = (index: number, field: keyof FaqRow, value: string) => {
    setFaqs((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const form = formRef.current;
      if (!form || document.hidden) return;
      const fd = new FormData(form);
      const nextTitle = String(fd.get("title") || "").trim();
      if (!nextTitle) return;
      const questions = fd.getAll("faq_question").map((value) => String(value));
      const answers = fd.getAll("faq_answer").map((value) => String(value));
      void fetch("/api/workspace/blog/autosave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: Number(fd.get("id") || postId || 0),
          title: nextTitle,
          slug: String(fd.get("slug") || ""),
          excerpt: String(fd.get("excerpt") || ""),
          bodyHtml: String(fd.get("body_html") || ""),
          seoTitle: String(fd.get("seo_title") || ""),
          seoDescription: String(fd.get("seo_description") || ""),
          coverPath: String(fd.get("cover_path") || ""),
          coverAlt: String(fd.get("cover_alt") || ""),
          faqs: questions.map((question, index) => ({ question, answer: answers[index] || "" })),
        }),
      })
        .then(async (res) => {
          const data = await res.json();
          if (res.ok && data.ok) {
            if (data.id && !postId) {
              setPostId(data.id);
              const idInput = form.querySelector<HTMLInputElement>('input[name="id"]');
              if (idInput) idInput.value = String(data.id);
              window.history.replaceState({}, "", `/workspace/blog/edit?id=${data.id}`);
            }
            setAutosaveMsg(`Autosaved ${new Date(data.savedAt || Date.now()).toLocaleTimeString()}`);
          }
        })
        .catch(() => undefined);
    }, 45000);
    return () => clearInterval(timer);
  }, [postId]);

  return (
    <form
      id="ws-post-form"
      ref={formRef}
      action={action}
      className="ws-post-editor"
      onSubmit={(event) => {
        const fd = new FormData(event.currentTarget);
        const status = String(fd.get("status") || "draft");
        const categoryId = Number(fd.get("category_id") || 0);
        if (status !== "draft" && !categoryId) {
          event.preventDefault();
          setFormError("Choose a category before publishing or scheduling this post.");
          return;
        }
        setFormError("");
      }}
    >
      <input type="hidden" name="id" value={postId || 0} />

      {autosaveMsg ? (
        <div className="ws-post-top">
          <p className="ws-post-autosave">{autosaveMsg}</p>
        </div>
      ) : null}
      {formError ? <p className="ws-post-error">{formError}</p> : null}

      <div className="ws-post-layout">
        <div className="ws-post-main">
          <section className="ws-post-panel ws-post-canvas">
            <label className="ws-post-title-label">
              <span className="ws-sr-only">Title</span>
              <input
                className="ws-post-title"
                name="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add title"
              />
            </label>
            <div className="ws-post-slug">
              <span className="ws-post-slug-prefix">/blog/</span>
              <input
                name="slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugPreview}
                aria-label="Slug"
              />
            </div>
          </section>

          <section className="ws-post-panel">
            <h2>Cover image</h2>
            <MediaPicker
              items={media}
              coverPath={post?.coverPath || ""}
              coverMediaId={post?.coverMediaId || null}
              coverAlt={coverAlt}
            />
            <label className="ws-label">
              Cover alt text
              <input
                name="cover_alt"
                type="text"
                value={coverAlt}
                onChange={(e) => setCoverAlt(e.target.value)}
                maxLength={255}
                placeholder="Describe the cover image"
              />
            </label>
          </section>

          <section className="ws-post-panel ws-post-canvas">
            <h2>Article body</h2>
            <BlogRichEditor name="body_html" initialHtml={post?.bodyHtml || ""} onUploadImage={onUploadImage} />
          </section>

          <section className="ws-post-panel">
            <h2>Excerpt</h2>
            <label className="ws-label">
              Summary shown on the blog listing
              <textarea
                name="excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
              />
            </label>
          </section>

          <section className="ws-post-panel">
            <h2>FAQs</h2>
            <p className="ws-muted">Questions shown after the article. Leave a row blank to skip it.</p>
            <div className="ws-faq-list">
              {faqs.map((faq, index) => (
                <div key={index} className="ws-faq-row">
                  <label className="ws-label">
                    Question
                    <input
                      name="faq_question"
                      type="text"
                      value={faq.question}
                      onChange={(e) => updateFaq(index, "question", e.target.value)}
                      maxLength={300}
                    />
                  </label>
                  <label className="ws-label">
                    Answer
                    <textarea
                      name="faq_answer"
                      rows={3}
                      value={faq.answer}
                      onChange={(e) => updateFaq(index, "answer", e.target.value)}
                      maxLength={2000}
                    />
                  </label>
                  <button
                    type="button"
                    className="ws-faq-remove"
                    onClick={() =>
                      setFaqs((rows) => {
                        const next = rows.filter((_, i) => i !== index);
                        return next.length ? next : [{ question: "", answer: "" }];
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFaqs((rows) => [...rows, { question: "", answer: "" }])}
            >
              Add FAQ
            </button>
          </section>

          <section className="ws-post-panel">
            <h2>SEO</h2>
            <label className="ws-label">
              SEO title
              <input
                name="seo_title"
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                maxLength={255}
              />
            </label>
            <p className={`ws-post-count${titleOver ? " is-over" : ""}`}>
              {seoTitle.length}/{SEO_TITLE_LIMIT}
              {titleOver ? " · Keep the full article title, up to 255 characters" : ""}
            </p>
            <label className="ws-label">
              Meta description
              <textarea
                name="seo_description"
                rows={3}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                maxLength={320}
              />
            </label>
            <p className={`ws-post-count${descriptionOver ? " is-over" : ""}`}>
              {seoDescription.length}/{SEO_DESCRIPTION_LIMIT}
              {descriptionOver ? " · Search descriptions work best at 155 characters or fewer" : ""}
            </p>
            <div className="ws-seo-preview" aria-label="Search preview">
              <p className="ws-seo-preview-url">intellisoft.in/blog/{slugPreview}</p>
              <p className="ws-seo-preview-title">{searchTitle}</p>
              <p className="ws-seo-preview-desc">{searchDescription}</p>
            </div>
          </section>
        </div>

        <aside className="ws-post-side">
          <section className="ws-post-panel">
            <h2>Writer</h2>
            <p>
              <strong>{authorName}</strong>
            </p>
            <p className="ws-muted">{authorNote}</p>
            {authorProfileHref ? (
              <p>
                <a href={authorProfileHref}>Edit writer profile</a>
              </p>
            ) : null}
          </section>

          <section className="ws-post-panel">
            <h2>Publish</h2>
            <label className="ws-label">
              Status
              <select name="status" defaultValue={resolveStatusDefault(post)}>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </label>
            <label className="ws-label">
              Publish date &amp; time
              <input name="published_at" type="datetime-local" defaultValue={post?.publishedAt || ""} />
            </label>
            <label className="ws-post-check">
              <input name="is_featured" type="checkbox" defaultChecked={Boolean(post?.isFeatured)} />
              Featured on /blog
            </label>
            {autosaveMsg ? <p className="ws-muted">{autosaveMsg}</p> : <p className="ws-muted">Autosave runs after a title is entered.</p>}
            <div className="ws-post-actions">
              {postId > 0 ? (
                <a href={`/workspace/blog/preview/${postId}`} className="btn btn-secondary">
                  Preview
                </a>
              ) : null}
              <a href="/workspace/blog" className="btn btn-secondary">
                Cancel
              </a>
              <button type="submit" className="btn btn-primary">
                Save post
              </button>
            </div>
          </section>

          <section className="ws-post-panel">
            <h2>Category</h2>
            <label className="ws-label">
              Category
              <select name="category_id" defaultValue={post?.categoryId || 0}>
                <option value={0}>None</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="ws-muted">Required before a post can be published or scheduled.</p>
          </section>

          <section className="ws-post-panel">
            <h2>Tags</h2>
            {tags.length ? (
              <div className="ws-post-tags">
                {tags.map((t) => (
                  <label key={t.id} className="ws-post-check">
                    <input
                      type="checkbox"
                      name="tag_ids"
                      value={t.id}
                      defaultChecked={selectedTagIds.includes(t.id)}
                    />
                    {t.name}
                  </label>
                ))}
              </div>
            ) : (
              <p className="ws-muted">No tags yet. Add tags from Categories &amp; Tags.</p>
            )}
          </section>
        </aside>
      </div>
    </form>
  );
}
