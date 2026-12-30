"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MediaUploadButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <label
      className={`btn btn-primary ws-upload-label${busy ? " is-busy" : ""}`}
      title="JPG, PNG, WebP, GIF, PDF · max 5 MB each"
    >
      {busy ? "Uploading…" : "Upload files"}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
        multiple
        hidden
        disabled={busy}
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          setBusy(true);
          try {
            for (const file of files) {
              const fd = new FormData();
              fd.set("file", file);
              const res = await fetch("/api/workspace/media/upload", { method: "POST", body: fd });
              const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
              if (!res.ok || !data?.ok) {
                window.alert(data?.error || `Could not upload ${file.name}.`);
                return;
              }
            }
            router.push("/workspace/media?folder=uploads&page=1");
            router.refresh();
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />
    </label>
  );
}
