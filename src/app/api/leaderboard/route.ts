import { NextRequest } from "next/server";
import { getLeaderboard } from "@/lib/queries";
import { getOptionalSessionUser } from "@/lib/session";
import { handleApiError } from "@/lib/errors";
import { getUserRank } from "@/lib/queries";

export async function GET(req: NextRequest) {
  try {
    const limit = Math.min(parseInt(req.nextUrl.searchParams.get("limit") ?? "50"), 100);
    const offset = parseInt(req.nextUrl.searchParams.get("offset") ?? "0");

    const entries = await getLeaderboard(limit, offset);
    const ranked = entries.map((entry, index) => ({
      ...entry,
      rank: offset + index + 1,
    }));

    const user = await getOptionalSessionUser();
    let currentUser = null;

    if (user?.id) {
      const rank = await getUserRank(user.id);
      const entry = ranked.find((e) => e.id === user.id);
      if (entry) {
        currentUser = { ...entry, rank };
      } else if (rank) {
        const allEntries = await getLeaderboard(1000, 0);
        const userEntry = allEntries.find((e) => e.id === user.id);
        if (userEntry) {
          currentUser = { ...userEntry, rank };
        }
      }
    }

    return Response.json({ entries: ranked, currentUser });
  } catch (error) {
    return handleApiError(error);
  }
}
