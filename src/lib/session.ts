import { auth } from "@/lib/auth";
import { UnauthorizedError } from "@/lib/errors";

export async function getSessionUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError();
  }
  return session.user;
}

export async function getOptionalSessionUser() {
  const session = await auth();
  return session?.user ?? null;
}
