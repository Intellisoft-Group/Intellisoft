"use client";

import { useEffect } from "react";

/**
 * Ports assets/js/main.js initMegaMenu for Next PublicShell pages
 * that do not load main.js.
 */
export function MegaNav() {
  useEffect(() => {
    const items = Array.from(
      document.querySelectorAll<HTMLElement>(".nav-desktop [data-mega]")
    );
    if (!items.length) return;

    let closeTimer: ReturnType<typeof setTimeout> | undefined;

    const closeAll = () => {
      items.forEach((item) => {
        item.classList.remove("open");
        const btn = item.querySelector(".nav-link");
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    };

    const cleanups: Array<() => void> = [];

    items.forEach((item) => {
      const btn = item.querySelector<HTMLElement>(".nav-link");
      const panel = item.querySelector<HTMLElement>(".mega-panel");
      if (!btn) return;

      const openItem = () => {
        clearTimeout(closeTimer);
        items.forEach((other) => {
          if (other === item) return;
          other.classList.remove("open");
          const otherBtn = other.querySelector(".nav-link");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        });
        item.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      };

      const scheduleClose = () => {
        closeTimer = setTimeout(closeAll, 140);
      };

      item.addEventListener("mouseenter", openItem);
      item.addEventListener("mouseleave", scheduleClose);
      btn.addEventListener("focus", openItem);

      const onFocusOut = (e: FocusEvent) => {
        if (!item.contains(e.relatedTarget as Node | null)) scheduleClose();
      };
      item.addEventListener("focusout", onFocusOut);

      cleanups.push(() => {
        item.removeEventListener("mouseenter", openItem);
        item.removeEventListener("mouseleave", scheduleClose);
        btn.removeEventListener("focus", openItem);
        item.removeEventListener("focusout", onFocusOut);
      });

      if (panel) {
        const clearClose = () => clearTimeout(closeTimer);
        panel.addEventListener("mouseenter", clearClose);
        panel.addEventListener("mouseleave", scheduleClose);
        cleanups.push(() => {
          panel.removeEventListener("mouseenter", clearClose);
          panel.removeEventListener("mouseleave", scheduleClose);
        });
      }
    });

    return () => {
      clearTimeout(closeTimer);
      cleanups.forEach((fn) => fn());
      closeAll();
    };
  }, []);

  return null;
}
