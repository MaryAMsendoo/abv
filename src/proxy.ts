// proxy.ts — runs before each page request (Next.js 16 "Proxy", formerly Middleware).
//
// admin.attractionsbyvera.com is the staff address: its home page opens the
// admin, and nothing on it is offered to search engines. The shop itself
// stays on attractionsbyvera.com.
import { NextResponse, type NextRequest } from "next/server";

function isAdminHost(host: string | null): boolean {
  return Boolean(host && host.split(":")[0]!.toLowerCase().startsWith("admin."));
}

export function proxy(request: NextRequest) {
  if (!isAdminHost(request.headers.get("host"))) return NextResponse.next();
  if (request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Pages only: not the API proxy, Next.js files, or images.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt|xml)$).*)"],
};
