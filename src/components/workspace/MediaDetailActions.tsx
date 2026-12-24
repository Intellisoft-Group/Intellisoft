"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MediaDetailActions({
  relativePath,
  publicUrl,
  folder,
}: {
  relativePath: string;
  publicUrl: string;
  folder: string;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(relativePath);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.alert("Could not copy path.");
    }
  };

  const deleteFile = async () => {
    if (busy) return;
    const ok = window.confirm(`Permanently delete ${relativePath}? This cannot be undone.`);
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/workspace/media/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths: [relativePath] }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        window.alert(data.error || "Delete failed.");
        return;
      }
      router.push(`/workspace/media?folder=${encodeURIComponent(folder)}&page=1`);
      router.refresh();
    } catch {
      window.alert("Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ws-media-detail-actions">
      <button type="button" className="btn btn-secondary" onClick={() => void copyPath()}>
        {copied ? "Copied" : "Copy path"}
      </button>
      <a className="btn btn-secondary" href={publicUrl} target="_blank" rel="noreferrer">
        Open file
      </a>
      <button
        type="button"
        className="btn btn-primary ws-media-delete-btn"
        disabled={busy}
        onClick={() => void deleteFile()}
      >
        {busy ? "Deleting…" : "Delete"}
      </button>
    </div>
  );
}
