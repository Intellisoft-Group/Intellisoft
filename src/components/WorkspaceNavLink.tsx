"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WorkspaceNavIcon } from "@/components/WorkspaceNavIcon";

function pathIsActive(pathname: string, href: string, exact: boolean, match: string[]) {
  if (pathname === href) return true;

  if (exact) {
    return match.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }

  return pathname.startsWith(`${href}/`);
}

export function WorkspaceNavLink({
  href,
  icon,
  exact = false,
  match = [],
  children,
}: {
  href: string;
  icon: Parameters<typeof WorkspaceNavIcon>[0]["name"];
  exact?: boolean;
  /** Extra routes that keep this item active (used with exact). */
  match?: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  const active = pathIsActive(pathname, href, exact, match);

  return (
    <Link href={href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
      <WorkspaceNavIcon name={icon} />
      <span>{children}</span>
    </Link>
  );
}
