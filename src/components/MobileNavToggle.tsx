"use client";

import { useEffect, useRef, useState } from "react";

const PANEL_ID = "site-mobile-nav";
const CLOSE_MS = 320;

function applyScrollLock(isOpen: boolean) {
  const header = document.querySelector<HTMLElement>(".site-header");
  document.body.classList.toggle("mobile-nav-open", isOpen);
  document.body.style.overflow = isOpen ? "hidden" : "";
  /* Rely on html { scrollbar-gutter: stable } — do not pad body/header or the toggle jumps */
  if (header && isOpen) header.classList.remove("header-at-footer");
}

export function MobileNavToggle() {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const panel = document.getElementById(PANEL_ID);
    if (!panel) return;

    const clearCloseTimer = () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };

    const onLinkClick = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a")) setOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    panel.addEventListener("click", onLinkClick);
    document.addEventListener("keydown", onKey);

    clearCloseTimer();

    if (open) {
      applyScrollLock(true);
      panel.classList.add("open");
    } else {
      panel.classList.remove("open");
      let closed = false;
      const finishClose = () => {
        if (closed) return;
        closed = true;
        clearCloseTimer();
        panel.removeEventListener("transitionend", onTransitionEnd);
        applyScrollLock(false);
      };
      const onTransitionEnd = (e: TransitionEvent) => {
        if (e.target !== panel) return;
        if (e.propertyName !== "opacity" && e.propertyName !== "transform") return;
        finishClose();
      };
      /* Already closed with no animation (first mount) */
      if (!document.body.classList.contains("mobile-nav-open")) {
        applyScrollLock(false);
      } else {
        panel.addEventListener("transitionend", onTransitionEnd);
        closeTimerRef.current = setTimeout(finishClose, CLOSE_MS);
      }
    }

    return () => {
      panel.removeEventListener("click", onLinkClick);
      document.removeEventListener("keydown", onKey);
      clearCloseTimer();
    };
  }, [open]);

  useEffect(() => {
    return () => {
      const panel = document.getElementById(PANEL_ID);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (!panel) return;
      panel.classList.remove("open");
      document.body.classList.remove("mobile-nav-open");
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
