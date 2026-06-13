import { getMatchById } from "@/lib/queries";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { isPredictionLocked, getPredictionLockAt } from "@/lib/predictions";
import { getOptionalSessionUser } from "@/lib/session";
import { db } from "@/db";
import { matchPredictions } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const match = await getMatchById(id);
    if (!match) throw new NotFoundError("Match");

    const user = await getOptionalSessionUser();
    let userPrediction = null;

    if (user) {
      userPrediction = await db.query.matchPredictions.findFirst({
        where: and(
          eq(matchPredictions.matchId, id),
          eq(matchPredictions.userId, user.id)
        ),
        with: {
          goalscorers: { with: { player: true } },
          assists: { with: { player: true } },
        },
      });
    }

    return Response.json({
      ...match,
      kickoffAt: match.kickoffAt.toISOString(),
      predictionLockAt: getPredictionLockAt(match.kickoffAt).toISOString(),
      isLocked: isPredictionLocked(match.kickoffAt, match.status),
      userPrediction,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
