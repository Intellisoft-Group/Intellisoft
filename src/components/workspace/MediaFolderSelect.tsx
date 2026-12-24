"use client";

import { useRouter } from "next/navigation";

export function MediaFolderSelect({
  folders,
  activeFolder,
}: {
  folders: { value: string; label: string }[];
  activeFolder: string;
}) {
  const router = useRouter();

  return (
    <select
      className="ws-media-folder-select"
      aria-label="Media folder"
      value={activeFolder}
      onChange={(e) => {
        const folder = e.target.value;
        router.push(`/workspace/media?folder=${encodeURIComponent(folder)}&page=1`);
      }}
    >
      {folders.map((folder) => (
        <option key={folder.value} value={folder.value}>
          {folder.label}
        </option>
      ))}
    </select>
  );
}
