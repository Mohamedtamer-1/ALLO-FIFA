import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

export const authConfig = {
  secret: process.env.AUTH_SECRET,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
    newUser: "/onboarding/username",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = (token.id as string) ?? token.sub ?? "";
        session.user.username = (token.username as string | null) ?? null;
        session.user.totalPoints = (token.totalPoints as number) ?? 0;
        session.user.needsUsername = Boolean(token.needsUsername);
      }
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const pathname = nextUrl.pathname;
      const isLoggedIn = !!auth?.user;

      // API routes handle their own auth — don't block them in middleware
      if (pathname.startsWith("/api/")) return true;

      const publicRoutes = ["/", "/login", "/rules"];
      const isPublicRoute = publicRoutes.includes(pathname);
      const isOnboardingRoute = pathname === "/onboarding/username";

      if (pathname === "/login" && isLoggedIn) {
        const dest = auth?.user?.needsUsername ? "/onboarding/username" : "/dashboard";
        return Response.redirect(new URL(dest, nextUrl));
      }

      if (isPublicRoute) return true;

      if (!isLoggedIn) return false;

      const needsUsername = auth?.user?.needsUsername;
      if (needsUsername && !isOnboardingRoute) {
        return Response.redirect(new URL("/onboarding/username", nextUrl));
      }
      if (!needsUsername && isOnboardingRoute) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
