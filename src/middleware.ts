import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "intellisoft_ws_session";

function isPublicHtmlPath(pathname: string): boolean {
  if (
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname.startsWith("/sitemap")
  ) {
    return false;
  }
  return !/\.[a-zA-Z0-9]+$/.test(pathname);
}

async function maintenanceEnabled(req: NextRequest): Promise<boolean> {
  try {
    const url = new URL("/api/v1/maintenance", req.nextUrl.origin);
    const res = await fetch(url, {
      cache: "no-store",
      headers: { "x-intellisoft-maintenance-check": "1" },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { enabled?: boolean };
    return Boolean(data.enabled);
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/workspace")) {
    if (pathname === "/workspace/login" || pathname.startsWith("/workspace/login/")) {
      return NextResponse.next();
    }

    const token = req.cookies.get(COOKIE_NAME)?.value;
    if (!token || !token.includes(".")) {
      const url = req.nextUrl.clone();
      url.pathname = "/workspace/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  }

  if (!isPublicHtmlPath(pathname)) {
    return NextResponse.next();
  }

  const maintenanceOn = await maintenanceEnabled(req);
  if (!maintenanceOn) {
    if (pathname === "/maintenance") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  const rewriteUrl = req.nextUrl.clone();
  rewriteUrl.pathname = "/maintenance";
  rewriteUrl.search = "";
  return NextResponse.rewrite(rewriteUrl, {
    status: 503,
    statusText: "Service Unavailable",
    headers: {
      "Retry-After": "3600",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|assets/).*)"],
};
