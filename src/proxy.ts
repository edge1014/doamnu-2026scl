import { NextRequest, NextResponse } from "next/server";

const EXHIBITION_COOKIE = "scl_exhibition_read_only";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/exhibition/exit") {
    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.delete(EXHIBITION_COOKIE);
    return response;
  }

  if (pathname.startsWith("/exhibition")) {
    const response = NextResponse.next();
    response.cookies.set(EXHIBITION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return response;
  }

  if (pathname.startsWith("/api/") && request.cookies.get(EXHIBITION_COOKIE)?.value === "1") {
    const isAuthFlow = pathname.startsWith("/api/auth/") && pathname !== "/api/auth/register-professor";
    if (!isAuthFlow && request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS") {
      return NextResponse.json({ error: "인증 전시 화면에서는 자료를 수정할 수 없습니다." }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/exhibition/:path*", "/api/:path*"],
};
