"use client";

import { useLayoutEffect } from "react";

/**
 * Mirrors assets/js/main.js initHeader for Next.js PublicShell pages
 * that do not load main.js: scrolled / overlay / hide-over-footer.
 * useLayoutEffect runs before paint to avoid invisible nav on dark heroes.
 */
export function HeaderScroll() {
  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    const footer = document.querySelector<HTMLElement>(".site-footer");
    if (!header) return;

    const findHero = () =>
      document.querySelector("[data-home-hero]") ||
      document.querySelector("main section.hero-home") ||
      document.querySelector(".site-main section.hero-home") ||
      document.querySelector("main section.page-hero") ||
      document.querySelector(".site-main section.page-hero") ||
      document.querySelector("main section.cap-hero") ||
      document.querySelector(".site-main section.cap-hero") ||
      document.querySelector("main section.service-hero") ||
      document.querySelector(".site-main section.service-hero");

    let footerIo: IntersectionObserver | null = null;
    let footerInTopBand = false;

    const syncAtFooter = () => {
      const menuOpen = document.body.classList.contains("mobile-nav-open");
      header.classList.toggle("header-at-footer", footerInTopBand && !menuOpen);
    };

    const onScroll = () => {
      /* Freeze theme while menu is open — avoids soft/jump mid-open */
      if (document.body.classList.contains("mobile-nav-open")) return;

      const scrolled = window.scrollY > 20;
      header.classList.toggle("scrolled", scrolled);

      const hero = findHero();
      let overlay = false;
      if (!scrolled && hero) {
        const heroBottom = hero.getBoundingClientRect().bottom;
        overlay = heroBottom > header.offsetHeight + 8;
      }
      header.classList.toggle("header-overlay", overlay);
      if (!footerInTopBand) header.classList.remove("header-at-footer");
    };

    const observeFooter = () => {
      if (!footer || typeof IntersectionObserver === "undefined") return;
      if (footerIo) footerIo.disconnect();
      const headerH = header.offsetHeight || 72;
      const bottomClip = Math.max(0, window.innerHeight - headerH);
      footerIo = new IntersectionObserver(
        (entries) => {
          footerInTopBand = entries.some((e) => e.isIntersecting);
          syncAtFooter();
        },
        {
          root: null,
          threshold: 0,
          rootMargin: `0px 0px -${bottomClip}px 0px`,
        }
      );
      footerIo.observe(footer);
    };

    const refresh = () => {
      observeFooter();
      onScroll();
    };

    onScroll();
    observeFooter();
    const frame = window.requestAnimationFrame(refresh);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("resize", observeFooter, { passive: true });
    window.addEventListener("load", refresh);

    const mo = new MutationObserver(syncAtFooter);
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    const main = document.querySelector(".site-main");
    const mainMo = main
      ? new MutationObserver(() => {
          window.requestAnimationFrame(refresh);
        })
      : null;
    if (main && mainMo) mainMo.observe(main, { childList: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("resize", observeFooter);
      window.removeEventListener("load", refresh);
      footerIo?.disconnect();
      mo.disconnect();
      mainMo?.disconnect();
      /* Keep theme classes during route changes — next effect re-syncs */
    };
  }, []);

  return null;
}
