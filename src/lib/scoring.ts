import { db } from "@/db";
import {
  matches,
  matchPredictions,
  players,
  users,
  userScores,
  scoringRuns,
  tournamentPredictions,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { POINTS } from "@/lib/constants";
import { getPredictionLockAt, resolveWinner, intersection } from "@/lib/predictions";
import type { PointsBreakdown } from "@/db/schema";

export async function scoreMatch(matchId: string): Promise<void> {
  const existingRun = await db.query.scoringRuns.findFirst({
    where: eq(scoringRuns.matchId, matchId),
  });

  if (existingRun?.status === "completed") return;

  if (!existingRun) {
    await db.insert(scoringRuns).values({ matchId, status: "running", startedAt: new Date() });
  } else {
    await db
      .update(scoringRuns)
      .set({ status: "running", startedAt: new Date() })
      .where(eq(scoringRuns.matchId, matchId));
  }

  try {
    const match = await db.query.matches.findFirst({
      where: eq(matches.id, matchId),
      with: {
        events: true,
        homeTeam: true,
        awayTeam: true,
      },
    });

    if (!match || match.status !== "finished") {
      throw new Error("Match not finished");
    }

    if (match.homeScore === null || match.awayScore === null) {
      throw new Error("Match scores not available");
    }

    const actualWinner = resolveWinner(
      match.homeScore,
      match.awayScore,
      match.homeTeamId,
      match.awayTeamId
    );

    const goalEvents = match.events.filter((e) =>
      ["goal", "penalty_goal"].includes(e.eventType)
    );
    const actualScorers = goalEvents
      .map((e) => e.playerId)
      .filter((id): id is string => id !== null);
    const actualAssists = goalEvents
      .map((e) => e.assistPlayerId)
      .filter((id): id is string => id !== null);

    const cleanSheetGk = await resolveCleanSheetGoalkeeper(
      matchId,
      match.homeTeamId,
      match.awayTeamId,
      match.homeScore,
      match.awayScore
    );

    const predictions = await db.query.matchPredictions.findMany({
      where: and(eq(matchPredictions.matchId, matchId), eq(matchPredictions.isScored, false)),
      with: {
        goalscorers: true,
        assists: true,
      },
    });

    let totalPointsAwarded = 0;

    for (const pred of predictions) {
      let total = 0;
      const breakdown: PointsBreakdown = {};
      const ledgerEntries: Array<{
        source: typeof userScores.$inferInsert.source;
        points: number;
        metadata?: Record<string, unknown>;
      }> = [];

      // Match winner
      if (pred.predictedWinnerId === actualWinner) {
        total += POINTS.match_winner;
        breakdown.matchWinner = { earned: POINTS.match_winner, max: POINTS.match_winner, correct: true };
        ledgerEntries.push({ source: "match_winner", points: POINTS.match_winner });
      } else {
        breakdown.matchWinner = { earned: 0, max: POINTS.match_winner, correct: false };
      }

      // Exact score
      if (
        pred.predictedHomeScore === match.homeScore &&
        pred.predictedAwayScore === match.awayScore
      ) {
        total += POINTS.exact_score;
        breakdown.exactScore = { earned: POINTS.exact_score, max: POINTS.exact_score, correct: true };
        ledgerEntries.push({ source: "exact_score", points: POINTS.exact_score });
      } else {
        breakdown.exactScore = { earned: 0, max: POINTS.exact_score, correct: false };
      }

      // Goalscorers
      const predictedScorers = pred.goalscorers.map((g) => g.playerId);
      const correctScorers = intersection(predictedScorers, actualScorers);
      const scorerPoints = correctScorers.length * POINTS.goalscorer;
      total += scorerPoints;
      breakdown.goalscorers = {
        earned: scorerPoints,
        max: predictedScorers.length * POINTS.goalscorer,
        correct: correctScorers,
      };
      for (const playerId of correctScorers) {
        ledgerEntries.push({
          source: "goalscorer",
          points: POINTS.goalscorer,
          metadata: { playerId },
        });
      }

      // Assists
      const predictedAssists = pred.assists.map((a) => a.playerId);
      const correctAssists = intersection(predictedAssists, actualAssists);
      const assistPoints = correctAssists.length * POINTS.assist;
      total += assistPoints;
      breakdown.assists = {
        earned: assistPoints,
        max: predictedAssists.length * POINTS.assist,
        correct: correctAssists,
      };
      for (const playerId of correctAssists) {
        ledgerEntries.push({
          source: "assist",
          points: POINTS.assist,
          metadata: { playerId },
        });
      }

      // Clean sheet
      if (pred.cleanSheetGkId && pred.cleanSheetGkId === cleanSheetGk) {
        total += POINTS.clean_sheet;
        breakdown.cleanSheet = { earned: POINTS.clean_sheet, max: POINTS.clean_sheet, correct: true };
        ledgerEntries.push({ source: "clean_sheet", points: POINTS.clean_sheet });
      } else {
        breakdown.cleanSheet = { earned: 0, max: POINTS.clean_sheet, correct: false };
      }

      await db.transaction(async (tx) => {
        await tx
          .update(matchPredictions)
          .set({
            pointsEarned: total,
            pointsBreakdown: breakdown,
            isScored: true,
            updatedAt: new Date(),
          })
          .where(eq(matchPredictions.id, pred.id));

        for (const entry of ledgerEntries) {
          await tx.insert(userScores).values({
            userId: pred.userId,
            matchId,
            source: entry.source,
            points: entry.points,
            metadata: entry.metadata,
          });
        }

        const [user] = await tx.select().from(users).where(eq(users.id, pred.userId));
        if (user) {
          await tx
            .update(users)
            .set({
              totalPoints: user.totalPoints + total,
              matchPoints: user.matchPoints + total,
              lastScoreAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(users.id, pred.userId));
        }
      });

      totalPointsAwarded += total;
    }

    await db
      .update(matches)
      .set({ isScored: true, scoredAt: new Date(), updatedAt: new Date() })
      .where(eq(matches.id, matchId));

    await db
      .update(scoringRuns)
      .set({
        status: "completed",
        completedAt: new Date(),
        usersProcessed: predictions.length,
        totalPointsAwarded,
      })
      .where(eq(scoringRuns.matchId, matchId));
  } catch (error) {
    await db
      .update(scoringRuns)
      .set({
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      })
      .where(eq(scoringRuns.matchId, matchId));
    throw error;
  }
}

async function resolveCleanSheetGoalkeeper(
  matchId: string,
  homeTeamId: string,
  awayTeamId: string,
  homeScore: number,
  awayScore: number
): Promise<string | null> {
  if (homeScore > 0 && awayScore > 0) return null;

  const cleanTeamId = homeScore === 0 ? homeTeamId : awayTeamId;

  const gk = await db.query.players.findFirst({
    where: and(eq(players.teamId, cleanTeamId), eq(players.position, "Goalkeeper")),
  });

  return gk?.id ?? null;
}

export async function lockDuePredictions(): Promise<number> {
  const now = new Date();
  const dueMatches = await db.query.matches.findMany({
    where: eq(matches.status, "scheduled"),
  });

  let locked = 0;
  for (const match of dueMatches) {
    const lockAt = getPredictionLockAt(match.kickoffAt);
    if (now >= lockAt) {
      await db
        .update(matchPredictions)
        .set({ isLocked: true, lockedAt: now })
        .where(
          and(eq(matchPredictions.matchId, match.id), eq(matchPredictions.isLocked, false))
        );
      locked++;
    }
  }
  return locked;
}

const STAGE_TO_TARGET: Record<string, typeof tournamentPredictions.$inferSelect.targetType> = {
  group: "group_qualifier",
  round_of_32: "round_of_32",
  round_of_16: "round_of_16",
  quarter_final: "quarter_final",
  semi_final: "semi_final",
  final: "finalist",
};

const STAGE_TO_POINTS: Record<string, number> = {
  group_qualifier: POINTS.group_qualifier,
  round_of_32: POINTS.round_of_32,
  round_of_16: POINTS.round_of_16_qualifier,
  quarter_final: POINTS.quarter_final_qualifier,
  semi_final: POINTS.semi_final_qualifier,
  finalist: POINTS.finalist,
};

const STAGE_TO_SOURCE: Record<string, typeof userScores.$inferInsert.source> = {
  group_qualifier: "group_qualifier",
  round_of_32: "group_qualifier",
  round_of_16: "round_of_16_qualifier",
  quarter_final: "quarter_final_qualifier",
  semi_final: "semi_final_qualifier",
  finalist: "finalist",
};

export async function scoreTournamentStage(
  stageType: string,
  qualifierTeamIds: string[]
): Promise<void> {
  const targetType = STAGE_TO_TARGET[stageType];
  if (!targetType) return;

  const points = STAGE_TO_POINTS[targetType];
  const source = STAGE_TO_SOURCE[targetType];

  const predictions = await db.query.tournamentPredictions.findMany({
    where: eq(tournamentPredictions.targetType, targetType),
  });

  for (const pred of predictions) {
    const isCorrect = qualifierTeamIds.includes(pred.teamId);
    if (isCorrect && !pred.isCorrect) {
      await db.transaction(async (tx) => {
        await tx
          .update(tournamentPredictions)
          .set({
            isCorrect: true,
            pointsEarned: points,
            resolvedAt: new Date(),
          })
          .where(eq(tournamentPredictions.id, pred.id));

        await tx.insert(userScores).values({
          userId: pred.userId,
          tournamentPredictionId: pred.id,
          source,
          points,
        });

        const [user] = await tx.select().from(users).where(eq(users.id, pred.userId));
        if (user) {
          await tx
            .update(users)
            .set({
              totalPoints: user.totalPoints + points,
              tournamentPoints: user.tournamentPoints + points,
              lastScoreAt: new Date(),
            })
            .where(eq(users.id, pred.userId));
        }
      });
    }
  }
}
