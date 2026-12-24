"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export type MediaGridItem = {
  key: string;
  relativePath: string;
  originalName: string;
  mimeType: string;
};

function mediaSrc(path: string) {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `/${path.replace(/^\//, "")}`;
}

function detailHref(path: string) {
  return `/workspace/media/view?path=${encodeURIComponent(path)}`;
}

export function MediaLibraryGrid({ items }: { items: MediaGridItem[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const selectedCount = selected.size;
  const allSelected = items.length > 0 && items.every((item) => selected.has(item.relativePath));
  const selectedPaths = useMemo(() => [...selected], [selected]);

  const toggle = (path: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(items.map((item) => item.relativePath)));
  };

  const clearSelection = () => setSelected(new Set());

  const deleteSelected = async () => {
    if (!selectedCount || busy) return;
    const ok = window.confirm(
      `Permanently delete ${selectedCount} file${selectedCount === 1 ? "" : "s"}? This cannot be undone.`
    );
    if (!ok) return;

    setBusy(true);
    try {
      const res = await fetch("/api/workspace/media/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths: selectedPaths }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        window.alert(data.error || "Delete failed.");
        return;
      }
      setSelected(new Set());
      router.refresh();
    } catch {
      window.alert("Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  if (!items.length) return null;

  return (
    <div className="ws-media-select-wrap">
      <div className="ws-media-select-bar">
        <button type="button" className="ws-media-select-toggle" onClick={toggleAll}>
          <span className={`ws-media-tick${allSelected ? " is-on" : ""}`} aria-hidden="true" />
          {allSelected ? "Deselect page" : "Select page"}
        </button>
      </div>

      <div className="ws-media-grid">
        {items.map((m) => {
          const isSelected = selected.has(m.relativePath);
          const isImage = m.mimeType.startsWith("image/") || m.mimeType === "image/svg+xml";
          return (
            <div
              key={m.key}
              className={`ws-media-tile${isSelected ? " is-selected" : ""}`}
            >
              <button
                type="button"
                className={`ws-media-tick ws-media-tick-corner${isSelected ? " is-on" : ""}`}
                aria-label={isSelected ? `Deselect ${m.originalName}` : `Select ${m.originalName}`}
                aria-pressed={isSelected}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggle(m.relativePath);
                }}
              />
              <Link href={detailHref(m.relativePath)} className="ws-media-tile-link" title={m.relativePath}>
                <span className="ws-media-tile-visual">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaSrc(m.relativePath)} alt="" loading="lazy" />
                  ) : (
                    <span className="ws-media-file-fallback">PDF</span>
                  )}
                  {isSelected ? <span className="ws-media-tile-veil" aria-hidden="true" /> : null}
                </span>
                <span className="ws-media-tile-name">{m.originalName}</span>
              </Link>
            </div>
          );
        })}
      </div>

      {selectedCount > 0 ? (
        <div className="ws-media-action-dock" role="region" aria-label="Selection actions">
          <div className="ws-media-action-dock-inner">
            <span className="ws-media-action-count">{selectedCount} selected</span>
            <div className="ws-media-action-dock-btns">
              <button type="button" className="btn btn-secondary" onClick={clearSelection} disabled={busy}>
                Clear
              </button>
              <button
                type="button"
                className="btn btn-primary ws-media-delete-btn"
                disabled={busy}
                onClick={() => void deleteSelected()}
              >
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
