import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username?: string | null;
      totalPoints?: number;
      needsUsername?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    username?: string | null;
    totalPoints?: number;
    needsUsername?: boolean;
  }
}

declare module "@auth/core/adapters" {
  interface AdapterUser {
    username?: string | null;
    totalPoints?: number;
  }
}
