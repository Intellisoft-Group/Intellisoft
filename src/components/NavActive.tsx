"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function normalizePath(path: string): string {
  const clean = path.replace(/\/+$/, "");
  return clean || "/";
}

function sectionForPath(pathname: string): string {
  const path = normalizePath(pathname);
  if (path === "/") return "/";
  if (
    path === "/about" ||
    path.startsWith("/about/") ||
    path === "/leadership" ||
    path.startsWith("/leadership/") ||
    path === "/team" ||
    path.startsWith("/team/") ||
    path === "/clients" ||
    path.startsWith("/clients/") ||
    path === "/contact" ||
    path.startsWith("/contact/")
  ) {
    return "/about";
  }
  if (path === "/services" || path.startsWith("/services/")) return "/services";
  if (path === "/blog" || path.startsWith("/blog/")) return "/blog";
  if (path === "/industries" || path.startsWith("/industries/") || path.startsWith("/industry/")) {
    return "/industries";
  }
  if (path === "/projects" || path.startsWith("/projects/")) return "/projects";
  if (path === "/careers" || path.startsWith("/careers/")) return "/careers";
  return path;
}

export function NavActive() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    const current = sectionForPath(pathname);
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".nav-desktop .nav-link"));
    links.forEach((link) => {
      const href = normalizePath(link.getAttribute("href") || "/");
      const active = href === current;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }, [pathname]);

  return null;
}
