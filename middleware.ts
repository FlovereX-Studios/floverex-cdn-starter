import type { NextFetchEvent, NextRequest } from "next/server";
import { NextResponse } from "next/server";

function getConfiguredCdnHosts() {
  const explicitHosts = (process.env.CDN_HOSTS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (explicitHosts.length > 0) {
    return explicitHosts;
  }

  const origin = process.env.CDN_PUBLIC_ORIGIN?.trim();
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.hostname) {
        return [parsed.hostname.toLowerCase()];
      }
    } catch {
      // Ignore malformed origin and continue to fallback.
    }
  }

  return [];
}

const CDN_HOSTS = getConfiguredCdnHosts();

function isCdnHost(hostname: string) {
  return CDN_HOSTS.includes(hostname.toLowerCase());
}

export default async function middleware(
  request: NextRequest,
  _event: NextFetchEvent
) {
  const { pathname } = request.nextUrl;
  const hostname = request.nextUrl.hostname.toLowerCase();

  if (!isCdnHost(hostname)) {
    return NextResponse.next();
  }

  if (pathname === "/") {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/cdn";
    return NextResponse.rewrite(rewriteUrl);
  }

  if (!pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/api/files${pathname}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
