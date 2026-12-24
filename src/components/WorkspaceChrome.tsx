"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function WorkspaceChrome({
  aside,
  title,
  actions,
  children,
}: {
  aside: React.ReactNode;
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={`ws-shell${open ? " is-nav-open" : ""}`}>
      <div className="ws-topbar">
        <Link href="/workspace" className="ws-topbar-brand" aria-label="Intellisoft Workspace">
          <img
            src="/assets/images/intellisoft-logo.png"
            alt="Intellisoft"
            width={160}
            height={40}
          />
        </Link>
        <button
          type="button"
          className={`ws-nav-toggle${open ? " is-open" : ""}`}
          aria-expanded={open}
          aria-controls="ws-aside"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
        </button>
      </div>

      {open ? (
        <button
          type="button"
          className="ws-nav-scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside id="ws-aside" className="ws-aside">
        {aside}
      </aside>

      <main className="ws-main">
        <header className="ws-main-header">
          <div className="ws-main-heading">
            <p className="ws-main-kicker">Workspace</p>
            <h1>{title}</h1>
          </div>
          {actions ? <div className="ws-main-actions">{actions}</div> : null}
        </header>
        {children}
      </main>
    </div>
  );
}
