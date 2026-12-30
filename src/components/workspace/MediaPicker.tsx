"use client";

import { useCallback, useState } from "react";

export type MediaItem = {
  id: number;
  relativePath: string;
  originalName: string;
  mimeType: string;
};

type Props = {
  items: MediaItem[];
  coverPath?: string;
  coverFieldName?: string;
  coverMediaIdName?: string;
  coverMediaId?: number | null;
  coverAlt?: string;
};

export function MediaPicker({
  items: initialItems,
  coverPath = "",
  coverFieldName = "cover_path",
  coverMediaIdName = "cover_media_id",
  coverMediaId = null,
  coverAlt = "",
}: Props) {
  const [items, setItems] = useState(initialItems);
  const [path, setPath] = useState(coverPath);
  const [mediaId, setMediaId] = useState<number>(coverMediaId || 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);

  const upload = useCallback(async (file: File): Promise<string | null> => {
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/workspace/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Upload failed");
        return null;
      }
      const next: MediaItem = {
        id: data.id || Date.now(),
        relativePath: data.path || data.location,
        originalName: file.name,
        mimeType: file.type,
      };
      setItems((prev) => [next, ...prev]);
      setPath(next.relativePath);
      setMediaId(next.id);
      return next.relativePath;
    } catch {
      setError("Upload failed");
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const images = items.filter((m) => m.mimeType.startsWith("image/")).slice(0, 24);

  return (
    <div className="ws-post-cover">
      <input type="hidden" name={coverFieldName} value={path} />
      <input type="hidden" name={coverMediaIdName} value={mediaId || ""} />

      {path ? (
        <div className="ws-post-cover-preview">
          <img src={path} alt={coverAlt} />
        </div>
      ) : (
        <div className="ws-post-cover-empty">No cover image selected</div>
      )}

      <div className="ws-post-cover-actions">
        <label className="btn btn-secondary">
          {busy ? "Uploading…" : path ? "Replace image" : "Set cover image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setLibraryOpen((open) => !open)}
        >
          {libraryOpen ? "Hide library" : "Choose from library"}
        </button>
        {path ? (
          <button
            type="button"
            className="ws-post-cover-remove"
            onClick={() => {
              setPath("");
              setMediaId(0);
            }}
          >
            Remove
          </button>
        ) : null}
      </div>

      <label className="ws-label">
        Image path
        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="/uploads/… or full URL"
        />
      </label>

      {error ? <p className="ws-post-cover-error">{error}</p> : null}

      {libraryOpen ? (
        <div className="ws-post-cover-library">
          {images.length ? (
            <div className="ws-media-grid">
              {images.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  className={`ws-media-item${path === m.relativePath ? " is-selected" : ""}`}
                  onClick={() => {
                    setPath(m.relativePath);
                    setMediaId(m.id);
                  }}
                >
                  <img src={m.relativePath} alt={m.originalName} loading="lazy" />
                  <figcaption>{m.originalName}</figcaption>
                </button>
              ))}
            </div>
          ) : (
            <p className="ws-muted">No images in the library yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

export async function uploadWorkspaceImage(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.set("file", file);
  const res = await fetch("/api/workspace/media/upload", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok || !data.ok) return null;
  return data.path || data.location || null;
}
