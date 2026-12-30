import { Suspense } from "react";
import Link from "next/link";
import { getContent } from "@/lib/content";
import { MobileNavToggle } from "@/components/MobileNavToggle";
import { HeaderScroll } from "@/components/HeaderScroll";
import { MegaNav } from "@/components/MegaNav";
import { NavActive } from "@/components/NavActive";
import { NavProgress } from "@/components/NavProgress";
import { maintenanceModeOn } from "@/lib/workspace-settings";
import { MaintenanceView } from "@/components/public/MaintenanceView";
import { SocialLinks } from "@/components/public/SocialLinks";

interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string; desc?: string }[];
}

interface FooterCol {
  title: string;
  links: { label: string; href: string }[];
}

interface SiteData {
  nav?: { main?: NavItem[] };
  footer?: { columns?: FooterCol[] };
  company?: { trademark?: string };
}

function normalizeHref(href: string): string {
  if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) return href || "/";
  const clean = href.replace(/^\/+/, "").replace(/\.html$/i, "");
  if (clean === "index" || clean === "") return "/";
  return `/${clean.replace(/\/+$/, "")}`;
}

function isCampusAmbassadorLink(href: string, label?: string): boolean {
  const path = normalizeHref(href);
  return path === "/campus-ambassador" || /campus ambassador/i.test(label || "");
}

const chevron = (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
    <path d="M2 4l4 4 4-4" />
  </svg>
);

export async function PublicShell({ children }: { children: React.ReactNode }) {
  if (await maintenanceModeOn()) {
    return <MaintenanceView />;
  }

  const site = await getContent<SiteData>("site");
  const navItems = (site.nav?.main || [
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Blog", href: "/blog" },
    { label: "Industries", href: "/industries" },
    { label: "Projects", href: "/projects" },
    { label: "Careers", href: "/careers" },
  ])
    .map((item) => {
      const children = item.children?.filter(
        (child) => !isCampusAmbassadorLink(child.href, child.label)
      );
      const onlySelf =
        Boolean(children?.length) &&
        children!.every((child) => normalizeHref(child.href) === normalizeHref(item.href));
      return {
        ...item,
        children: children?.length && !onlySelf ? children : undefined,
      };
    })
    .filter((item) => !isCampusAmbassadorLink(item.href, item.label));
  const footerCols = (site.footer?.columns || []).map((col) => ({
    ...col,
    links: col.links.filter((link) => !isCampusAmbassadorLink(link.href, link.label)),
  }));
  const trademarkNote = site.company?.trademark || "Intellisoft™ is an applied trademark in India.";

  return (
    <>
      <HeaderScroll />
      <MegaNav />
      <NavActive />
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="logo" href="/" aria-label="Intellisoft home">
            <img
              className="logo-img logo-header"
              src="/assets/images/logo.svg"
              alt="Intellisoft"
              width={160}
              height={40}
              decoding="async"
            />
          </Link>
          <nav className="nav-desktop" aria-label="Primary">
            <div className="nav-item">
              <Link className="nav-link" href="/">
                <span className="nav-label">Home</span>
              </Link>
            </div>
            {navItems.map((item) => {
              const href = normalizeHref(item.href);
              const hasChildren = Boolean(item.children?.length);
              if (hasChildren) {
                const wide = (item.children?.length || 0) > 4 ? " mega-grid--wide" : "";
                return (
                  <div className="nav-item" data-mega key={item.label}>
                    <Link className="nav-link" href={href} aria-expanded="false" aria-haspopup="true">
                      <span className="nav-label">{item.label}</span>
                      {chevron}
                    </Link>
                    <div className="mega-panel">
                      <div className={`mega-grid${wide}`}>
                        {item.children!.map((ch) => (
                          <Link className="mega-link" key={ch.label} href={normalizeHref(ch.href)}>
                            <strong>{ch.label}</strong>
                            <span>{ch.desc || ""}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div className="nav-item" key={item.label}>
                  <Link className="nav-link" href={href}>
                    <span className="nav-label">{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </nav>
          <div className="header-actions">
            <Link className="btn btn-secondary" href="/contact">
              Contact
            </Link>
            <Link className="btn btn-primary" href="/enquiry">
              Enquiry
            </Link>
            <MobileNavToggle />
          </div>
        </div>
      </header>

      <div className="mobile-nav" id="site-mobile-nav" data-mobile-nav>
        <Link href="/">Home</Link>
        {navItems.map((item) => {
          const href = normalizeHref(item.href);
          const hasChildren = Boolean(item.children?.length);
          if (hasChildren) {
            return (
              <div className="mobile-group" key={item.label}>
                <button className="mobile-toggle" type="button" aria-expanded="false">
                  {item.label} {chevron}
                </button>
                <div className="mobile-submenu">
                  <div className="mobile-submenu-inner">
                    {item.children!.map((ch) => (
                      <Link key={ch.label} href={normalizeHref(ch.href)}>
                        {ch.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <Link key={item.label} href={href}>
              {item.label}
            </Link>
          );
        })}
        <Link href="/contact">Contact</Link>
      </div>

      <div className="site-main">{children}</div>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Link className="logo" href="/" aria-label="Intellisoft home">
                <img
                  className="logo-img logo-footer"
                  src="/assets/images/logo.svg"
                  alt="Intellisoft"
                  width={160}
                  height={40}
                />
              </Link>
              <p className="footer-brand-note">{trademarkNote}</p>
              <SocialLinks />
            </div>
            {footerCols.map((col) => (
              <div className="footer-col" key={col.title}>
                <h4>{col.title}</h4>
                <ul>
                  {col.links.map((lnk) => (
                    <li key={lnk.label + lnk.href}>
                      <Link href={normalizeHref(lnk.href)}>{lnk.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="footer-bottom">
            <p>
              &copy; {new Date().getFullYear()} <strong>Intellisoft</strong>. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
