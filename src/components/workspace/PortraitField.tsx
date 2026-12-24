"use client";

import { useCallback, useState } from "react";
import type { MediaItem } from "@/components/workspace/MediaPicker";

function mediaSrc(path: string) {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `/${path.replace(/^\//, "")}`;
}

export function PortraitField({
  name = "portrait",
  defaultValue = "",
  items: initialItems = [],
  onChange,
}: {
  name?: string;
  defaultValue?: string;
  items?: MediaItem[];
  onChange?: (path: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const updateValue = (path: string) => {
    setValue(path);
    onChange?.(path);
  };
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);

  const previewSrc = mediaSrc(value);

  const upload = useCallback(
    async (file: File) => {
      setBusy(true);
      setError("");
      try {
        const fd = new FormData();
        fd.set("file", file);
        const res = await fetch("/api/workspace/media/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.error || "Upload failed");
          return;
        }
        const path = String(data.path || data.location || "");
        const next: MediaItem = {
          id: data.id || Date.now(),
          relativePath: path,
          originalName: file.name,
          mimeType: file.type,
        };
        setItems((prev) => [next, ...prev]);
        setValue(path);
        onChange?.(path);
        setLibraryOpen(false);
      } catch {
        setError("Upload failed");
      } finally {
        setBusy(false);
      }
    },
    [onChange]
  );

  const images = items.filter((m) => !m.mimeType || m.mimeType.startsWith("image/"));

  return (
    <div className="ws-profile-photo">
      <input type="hidden" name={name} value={value} />
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewSrc} alt="" className="ws-profile-photo-preview" />
      ) : (
        <div className="ws-profile-photo-empty">Add a photo</div>
      )}

      <div className="ws-profile-photo-actions">
        <button type="button" className="btn btn-secondary" onClick={() => setLibraryOpen((v) => !v)}>
          {libraryOpen ? "Close library" : "Choose photo"}
        </button>
        <label className="btn btn-secondary ws-form-upload-btn">
          {busy ? "Uploading…" : "Upload"}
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
        {value ? (
          <button type="button" className="ws-link-btn" onClick={() => updateValue("")}>
            Remove
          </button>
        ) : null}
      </div>

      {error ? <span className="ws-form-error">{error}</span> : null}

      {libraryOpen ? (
        <div className="ws-portrait-library">
          {images.length === 0 ? (
            <p className="ws-muted" style={{ margin: 0 }}>
              No images in the media library yet. Upload one or add files under Media Library.
            </p>
          ) : (
            <div className="ws-media-grid">
              {images.slice(0, 48).map((m) => {
                const selected = value === m.relativePath || mediaSrc(value) === mediaSrc(m.relativePath);
                return (
                  <button
                    type="button"
                    key={m.id}
                    className={`ws-media-item${selected ? " is-selected" : ""}`}
                    onClick={() => {
                      updateValue(m.relativePath);
                      setLibraryOpen(false);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaSrc(m.relativePath)} alt={m.originalName} loading="lazy" />
                    <figcaption>{m.originalName}</figcaption>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
