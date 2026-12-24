"use client";

import { useEffect, useState } from "react";

const PANEL_ID = "site-mobile-nav";
let snapFrame = 0;

function cancelHeaderSnap() {
  if (!snapFrame) return;
  cancelAnimationFrame(snapFrame);
  snapFrame = 0;
}

function releaseHeaderSnap() {
  cancelHeaderSnap();
  snapFrame = requestAnimationFrame(() => {
    snapFrame = requestAnimationFrame(() => {
      document.body.classList.remove("mobile-nav-snap");
      snapFrame = 0;
    });
  });
}

function applyScrollLock(isOpen: boolean) {
  const header = document.querySelector<HTMLElement>(".site-header");
  const wasOpen = document.body.classList.contains("mobile-nav-open");
  /* Keep the header transition off until the closed style paints, so the white logo strip clears with the panel */
  if (isOpen) {
    cancelHeaderSnap();
    document.body.classList.remove("mobile-nav-snap");
  } else if (wasOpen) {
    document.body.classList.add("mobile-nav-snap");
  }
  document.body.classList.toggle("mobile-nav-open", isOpen);
  document.body.style.overflow = isOpen ? "hidden" : "";
  /* Rely on html { scrollbar-gutter: stable } — do not pad body/header or the toggle jumps */
  if (header && isOpen) header.classList.remove("header-at-footer");
  if (!isOpen && wasOpen) releaseHeaderSnap();
}

export function MobileNavToggle() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const panel = document.getElementById(PANEL_ID);
    if (!panel) return;

    const onLinkClick = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a")) setOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    panel.addEventListener("click", onLinkClick);
    document.addEventListener("keydown", onKey);

    if (open) {
      applyScrollLock(true);
      panel.classList.add("open");
    } else {
      applyScrollLock(false);
      panel.classList.remove("open");
    }

    return () => {
      panel.removeEventListener("click", onLinkClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      const panel = document.getElementById(PANEL_ID);
      if (!panel) return;
      cancelHeaderSnap();
      panel.classList.remove("open");
      document.body.classList.remove("mobile-nav-open");
      document.body.classList.remove("mobile-nav-snap");
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const panel = document.getElementById(PANEL_ID);
    if (!panel) return;

    const onToggleClick = (e: Event) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>(".mobile-toggle");
      if (!btn || !panel.contains(btn)) return;
      const group = btn.closest(".mobile-group");
      if (!group) return;
      const willOpen = !group.classList.contains("open");
      panel.querySelectorAll(".mobile-group").forEach((g) => {
        g.classList.remove("open");
        g.querySelector(".mobile-toggle")?.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        group.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    };

    panel.addEventListener("click", onToggleClick);
    return () => panel.removeEventListener("click", onToggleClick);
  }, []);

  return (
    <button
      className={`menu-toggle${open ? " is-open" : ""}`}
      type="button"
      aria-label={open ? "Close menu" : "Open menu"}
      aria-expanded={open}
      aria-controls={PANEL_ID}
      onClick={() => setOpen((v) => !v)}
    >
      <span />
    </button>
  );
}
