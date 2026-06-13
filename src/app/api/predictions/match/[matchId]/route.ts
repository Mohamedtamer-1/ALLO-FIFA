import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  matchPredictions,
  matchPredictionGoalscorers,
  matchPredictionAssists,
  matches,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSessionUser } from "@/lib/session";
import { handleApiError, NotFoundError, PredictionLockedError } from "@/lib/errors";
import { isPredictionLocked } from "@/lib/predictions";

const predictionSchema = z.object({
  predictedHomeScore: z.number().int().min(0).max(20),
  predictedAwayScore: z.number().int().min(0).max(20),
  predictedWinnerId: z.string().uuid().nullable(),
  goalscorerIds: z.array(z.string().uuid()).max(10).default([]),
  assistIds: z.array(z.string().uuid()).max(10).default([]),
  cleanSheetGkId: z.string().uuid().nullable().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const user = await getSessionUser();
    const { matchId } = await params;

    const prediction = await db.query.matchPredictions.findFirst({
      where: and(
        eq(matchPredictions.matchId, matchId),
        eq(matchPredictions.userId, user.id)
      ),
      with: {
        goalscorers: { with: { player: true } },
        assists: { with: { player: true } },
      },
    });

    return Response.json(prediction);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const user = await getSessionUser();
    const { matchId } = await params;
    const body = await req.json();
    const data = predictionSchema.parse(body);

    const match = await db.query.matches.findFirst({
      where: eq(matches.id, matchId),
    });
    if (!match) throw new NotFoundError("Match");

    if (isPredictionLocked(match.kickoffAt, match.status)) {
      throw new PredictionLockedError(matchId);
    }

    const existing = await db.query.matchPredictions.findFirst({
      where: and(
        eq(matchPredictions.matchId, matchId),
        eq(matchPredictions.userId, user.id)
      ),
    });

    let predictionId: string;

    if (existing) {
      await db
        .update(matchPredictions)
        .set({
          predictedHomeScore: data.predictedHomeScore,
          predictedAwayScore: data.predictedAwayScore,
          predictedWinnerId: data.predictedWinnerId,
          cleanSheetGkId: data.cleanSheetGkId ?? null,
          updatedAt: new Date(),
        })
        .where(eq(matchPredictions.id, existing.id));

      predictionId = existing.id;

      await db
        .delete(matchPredictionGoalscorers)
        .where(eq(matchPredictionGoalscorers.predictionId, existing.id));
      await db
        .delete(matchPredictionAssists)
        .where(eq(matchPredictionAssists.predictionId, existing.id));
    } else {
      const [created] = await db
        .insert(matchPredictions)
        .values({
          userId: user.id,
          matchId,
          predictedHomeScore: data.predictedHomeScore,
          predictedAwayScore: data.predictedAwayScore,
          predictedWinnerId: data.predictedWinnerId,
          cleanSheetGkId: data.cleanSheetGkId ?? null,
        })
        .returning();
      predictionId = created.id;
    }

    if (data.goalscorerIds.length > 0) {
      await db.insert(matchPredictionGoalscorers).values(
        data.goalscorerIds.map((playerId) => ({
          predictionId,
          playerId,
        }))
      );
    }

    if (data.assistIds.length > 0) {
      await db.insert(matchPredictionAssists).values(
        data.assistIds.map((playerId) => ({
          predictionId,
          playerId,
        }))
      );
    }

    const saved = await db.query.matchPredictions.findFirst({
      where: eq(matchPredictions.id, predictionId),
      with: {
        goalscorers: { with: { player: true } },
        assists: { with: { player: true } },
      },
    });

    return Response.json(saved);
  } catch (error) {
    return handleApiError(error);
  }
}
