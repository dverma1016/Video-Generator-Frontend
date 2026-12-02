import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function passwordOk(request: NextRequest, password: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("basic ")) return false;
  try {
    const decoded = atob(header.slice(6).trim());
    return same(decoded.slice(decoded.indexOf(":") + 1), password);
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const password = process.env.STUDIO_PASSWORD;
  if (password && !passwordOk(request, password)) {
    return new NextResponse("Sign in to use the studio.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Video studio", charset="UTF-8"' },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.svg).*)"],
};
