import type { ReactNode } from "react";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="/assets/css/workspace.css?v=20261222rh2" />
      {children}
    </>
  );
}
