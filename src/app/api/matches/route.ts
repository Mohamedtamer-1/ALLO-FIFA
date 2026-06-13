import { NextRequest } from "next/server";
import { getMatches } from "@/lib/queries";
import { handleApiError } from "@/lib/errors";
import { isPredictionLocked, getPredictionLockAt } from "@/lib/predictions";

function serializeMatch(m: Awaited<ReturnType<typeof getMatches>>[number]) {
  return {
    ...m,
    kickoffAt: m.kickoffAt.toISOString(),
    predictionLockAt: getPredictionLockAt(m.kickoffAt).toISOString(),
    isLocked: isPredictionLocked(m.kickoffAt, m.status),
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const stage = searchParams.get("stage") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const groupId = searchParams.get("groupId") ?? undefined;

    const allMatches = await getMatches({ stage, status, groupId });
    return Response.json(allMatches.map(serializeMatch));
  } catch (error) {
    return handleApiError(error);
  }
}
