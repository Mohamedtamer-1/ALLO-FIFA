import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import {
  users,
  accounts,
  sessions,
  verificationTokens,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        token.id = user.id;
      }

      if (token.id) {
        const dbUser = await db.query.users.findFirst({
          where: eq(users.id, token.id as string),
        });
        if (dbUser) {
          token.username = dbUser.username;
          token.totalPoints = dbUser.totalPoints;
          token.needsUsername = !dbUser.username;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        const dbUser = await db.query.users.findFirst({
          where: eq(users.id, token.id as string),
        });
        if (dbUser) {
          session.user.id = dbUser.id;
          session.user.username = dbUser.username;
          session.user.totalPoints = dbUser.totalPoints;
          session.user.needsUsername = !dbUser.username;
        }
      }
      return session;
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === "google" && user.email) {
        const existing = await db.query.users.findFirst({
          where: eq(users.email, user.email),
        });
        if (existing) {
          await db
            .update(users)
            .set({
              name: profile?.name ?? user.name ?? existing.name,
              image: profile?.picture ?? user.image ?? existing.image,
              googleId: account.providerAccountId,
              updatedAt: new Date(),
            })
            .where(eq(users.id, existing.id));
        }
      }
      return true;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
  },
});
