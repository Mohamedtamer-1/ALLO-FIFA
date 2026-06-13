import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { tournamentPredictions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSessionUser } from "@/lib/session";
import { handleApiError } from "@/lib/errors";

const tournamentPredictionSchema = z.object({
  targetType: z.enum([
    "group_qualifier",
    "round_of_32",
    "round_of_16",
    "quarter_final",
    "semi_final",
    "finalist",
  ]),
  teamId: z.string().uuid(),
  groupId: z.string().uuid().optional(),
  predictedPosition: z.number().int().min(1).max(4).optional(),
});

export async function GET() {
  try {
    const user = await getSessionUser();
    const predictions = await db.query.tournamentPredictions.findMany({
      where: eq(tournamentPredictions.userId, user.id),
      with: { team: true },
    });
    return Response.json(predictions);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const data = tournamentPredictionSchema.parse(body);

    const existing = await db.query.tournamentPredictions.findFirst({
      where: and(
        eq(tournamentPredictions.userId, user.id),
        eq(tournamentPredictions.targetType, data.targetType),
        eq(tournamentPredictions.teamId, data.teamId)
      ),
    });

    if (existing?.isLocked) {
      return Response.json({ error: "Tournament predictions are locked" }, { status: 423 });
    }

    if (existing) {
      await db
        .update(tournamentPredictions)
        .set({
          groupId: data.groupId ?? null,
          predictedPosition: data.predictedPosition ?? null,
          updatedAt: new Date(),
        })
        .where(eq(tournamentPredictions.id, existing.id));
      return Response.json({ id: existing.id, updated: true });
    }

    const [created] = await db
      .insert(tournamentPredictions)
      .values({
        userId: user.id,
        targetType: data.targetType,
        teamId: data.teamId,
        groupId: data.groupId ?? null,
        predictedPosition: data.predictedPosition ?? null,
      })
      .returning();

    return Response.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
