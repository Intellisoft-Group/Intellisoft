"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BlogRichEditor } from "@/components/workspace/BlogRichEditor";
import { MediaPicker, type MediaItem, uploadWorkspaceImage } from "@/components/workspace/MediaPicker";

type Category = { id: number; name: string };
type Tag = { id: number; name: string };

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
  coverMediaId?: number | null;
  publishedAt?: string;
};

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

export function BlogEditorForm({
  action,
  post,
  categories,
  tags,
  selectedTagIds,
  media,
}: {
  action: (formData: FormData) => void | Promise<void>;
  post: Post | null;
  categories: Category[];
  tags: Tag[];
  selectedTagIds: number[];
  media: MediaItem[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [postId, setPostId] = useState(post?.id || 0);
  const [autosaveMsg, setAutosaveMsg] = useState("");
  const [title, setTitle] = useState(post?.title || "");
  const [slug, setSlug] = useState(post?.slug || "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription || "");
  const slugPreview = useMemo(() => previewSlug(title, slug), [title, slug]);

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

  useEffect(() => {
    const timer = setInterval(() => {
      const form = formRef.current;
      if (!form || document.hidden) return;
      const fd = new FormData(form);
      const nextTitle = String(fd.get("title") || "").trim();
      if (!nextTitle) return;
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
    <form id="ws-post-form" ref={formRef} action={action} className="ws-post-editor">
      <input type="hidden" name="id" value={postId || 0} />

      {autosaveMsg ? (
        <div className="ws-post-top">
          <p className="ws-post-autosave">{autosaveMsg}</p>
        </div>
      ) : null}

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
            <BlogRichEditor name="body_html" initialHtml={post?.bodyHtml || ""} onUploadImage={onUploadImage} />
          </section>

          <section className="ws-post-panel">
            <h2>Excerpt</h2>
            <label className="ws-label">
              Summary shown on the blog listing
              <textarea name="excerpt" rows={3} defaultValue={post?.excerpt || ""} />
            </label>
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
            <p className="ws-post-count">{seoTitle.length}/255</p>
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
            <p className="ws-post-count">{seoDescription.length}/320</p>
          </section>
        </div>

        <aside className="ws-post-side">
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

          <section className="ws-post-panel">
            <h2>Cover image</h2>
            <MediaPicker items={media} coverPath={post?.coverPath || ""} coverMediaId={post?.coverMediaId || null} />
          </section>
        </aside>
      </div>
    </form>
  );
}
