import { middlewareAuth } from "@/lib/auth.edge";

export default middlewareAuth;

export const config = {
  // Never run middleware on auth API routes — required for OAuth PKCE cookies
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
