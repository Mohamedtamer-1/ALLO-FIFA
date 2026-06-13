import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/session";
import { handleApiError } from "@/lib/errors";
import { USERNAME_REGEX, RESERVED_USERNAMES } from "@/lib/constants";
import { checkUsernameAvailable } from "@/lib/queries";

const usernameSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(20)
    .regex(USERNAME_REGEX, "Username must be 3-20 alphanumeric characters or underscores"),
});

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    const body = await req.json();
    const { username } = usernameSchema.parse(body);

    if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
      return Response.json({ error: "Username is reserved" }, { status: 400 });
    }

    const available = await checkUsernameAvailable(username);
    if (!available) {
      return Response.json({ error: "Username already taken" }, { status: 409 });
    }

    const existing = await db.query.users.findFirst({
      where: eq(users.id, sessionUser.id),
    });

    if (existing?.username) {
      return Response.json({ error: "Username already set" }, { status: 400 });
    }

    await db
      .update(users)
      .set({
        username,
        usernameSetAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, sessionUser.id));

    return Response.json({ username });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const username = req.nextUrl.searchParams.get("username");
    if (!username) {
      return Response.json({ error: "Username required" }, { status: 400 });
    }

    if (!USERNAME_REGEX.test(username)) {
      return Response.json({ available: false, reason: "Invalid format" });
    }

    if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
      return Response.json({ available: false, reason: "Reserved" });
    }

    const available = await checkUsernameAvailable(username);
    return Response.json({ available });
  } catch (error) {
    return handleApiError(error);
  }
}
