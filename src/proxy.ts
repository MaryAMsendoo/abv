// proxy.ts — runs before each page request (Next.js 16 "Proxy", formerly Middleware).
//
// admin.attractionsbyvera.com is the staff address: its home page opens the
// admin, and nothing on it is offered to search engines. The shop itself
// stays on attractionsbyvera.com.
import { NextResponse, type NextRequest } from "next/server";
import { isAdminHostname } from "@/lib/admin-hostname";

/** What the staff address serves: the admin and signing in. */
const STAFF_PAGES = ["/admin", "/login", "/forgot-password", "/reset-password", "/verify-email"];

export function proxy(request: NextRequest) {
  const host = request.headers.get("host");
  if (!isAdminHostname(host)) return NextResponse.next();
  const path = request.nextUrl.pathname;
  // Home and "create an account" lead to the admin sign-in.
  if (path === "/" || path === "/register" || path.startsWith("/register/")) {
    const url = request.nextUrl.clone();
    url.pathname = path === "/" ? "/admin" : "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // Shop pages (shop, products, cart…) belong on the shop's own address.
  if (!STAFF_PAGES.some((page) => path === page || path.startsWith(`${page}/`))) {
    const shop = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${host!.split(":")[0]!.slice("admin.".length)}`);
    return NextResponse.redirect(shop);
  }
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Pages only: not the API proxy, Next.js files, or images.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt|xml)$).*)"],
};
