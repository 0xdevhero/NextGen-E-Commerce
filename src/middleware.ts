import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";

const COOKIE_NAME = "nextgen_session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublicLogin =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/seller/login" ||
    pathname === "/admin/login" ||
    pathname === "/support/login";

  if (isPublicLogin) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname.startsWith("/account")) {
    if (!session) {
      const url = new URL("/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (session.role === "support_agent" || session.role === "support_lead") {
      return NextResponse.redirect(new URL("/support", req.url));
    }
    if (session.role === "admin") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/seller")) {
    if (!session || (session.role !== "seller" && session.role !== "admin")) {
      const url = new URL("/seller/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/support")) {
    if (session?.role === "admin") {
      return NextResponse.redirect(new URL("/admin/support", req.url));
    }
    const allowed =
      session &&
      (session.role === "support_agent" || session.role === "support_lead");
    if (!allowed) {
      const url = new URL("/support/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!session || session.role !== "admin") {
      const url = new URL("/admin/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/seller/:path*", "/support/:path*", "/admin/:path*"],
};
