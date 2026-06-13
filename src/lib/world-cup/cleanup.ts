import { db } from "@/db";
import {
  userScores,
  matchPredictionGoalscorers,
  matchPredictionAssists,
  matchPredictions,
  tournamentPredictions,
  scoringRuns,
  matchEvents,
  matchPlayerStats,
  stageQualifiers,
  groupStandings,
  matches,
  players,
  teams,
  groups,
  syncLogs,
  users,
} from "@/db/schema";
import { count } from "drizzle-orm";
import { startSyncLog, completeSyncLog, logInfo } from "./sync-logger";

export interface CleanupResult {
  tablesCleared: string[];
  usersReset: number;
}

/**
 * Removes all tournament data so only a fresh 2026 import remains.
 * Preserves users, auth accounts, and tournament stage definitions.
 */
export async function cleanTournamentData(options?: {
  clearSyncLogs?: boolean;
  resetUserPoints?: boolean;
}): Promise<CleanupResult> {
  const clearSyncLogs = options?.clearSyncLogs ?? true;
  const resetUserPoints = options?.resetUserPoints ?? true;

  const logId = await startSyncLog("tournament_cleanup");
  logInfo("Cleaning all tournament data from database...");

  const tablesCleared: string[] = [];

  try {
    // Prediction & scoring dependents (no cascade on some FKs)
    await db.delete(userScores);
    tablesCleared.push("user_scores");

    await db.delete(matchPredictionGoalscorers);
    tablesCleared.push("match_prediction_goalscorers");

    await db.delete(matchPredictionAssists);
    tablesCleared.push("match_prediction_assists");

    await db.delete(matchPredictions);
    tablesCleared.push("match_predictions");

    await db.delete(tournamentPredictions);
    tablesCleared.push("tournament_predictions");

    await db.delete(scoringRuns);
    tablesCleared.push("scoring_runs");

    await db.delete(matchEvents);
    tablesCleared.push("match_events");

    await db.delete(matchPlayerStats);
    tablesCleared.push("match_player_stats");

    await db.delete(stageQualifiers);
    tablesCleared.push("stage_qualifiers");

    await db.delete(groupStandings);
    tablesCleared.push("group_standings");

    await db.delete(matches);
    tablesCleared.push("matches");

    await db.delete(players);
    tablesCleared.push("players");

    await db.delete(teams);
    tablesCleared.push("teams");

    await db.delete(groups);
    tablesCleared.push("groups");

    if (clearSyncLogs) {
      await db.delete(syncLogs);
      tablesCleared.push("sync_logs");
    }

    let usersReset = 0;
    if (resetUserPoints) {
      const updated = await db
        .update(users)
        .set({
          totalPoints: 0,
          matchPoints: 0,
          tournamentPoints: 0,
          lastScoreAt: null,
          updatedAt: new Date(),
        })
        .returning({ id: users.id });
      usersReset = updated.length;
      tablesCleared.push("users (points reset)");
    }

    const result: CleanupResult = { tablesCleared, usersReset };
    await completeSyncLog(logId, "success", "Tournament data cleanup completed", result);
    return result;
  } catch (error) {
    await completeSyncLog(
      logId,
      "failed",
      error instanceof Error ? error.message : "Tournament cleanup failed"
    );
    throw error;
  }
}

/** Quick count check — should be zero after cleanup. */
export async function countTournamentRows() {
  const [[t], [m], [p]] = await Promise.all([
    db.select({ count: count() }).from(teams),
    db.select({ count: count() }).from(matches),
    db.select({ count: count() }).from(players),
  ]);
  return {
    teams: Number(t?.count ?? 0),
    matches: Number(m?.count ?? 0),
    players: Number(p?.count ?? 0),
  };
}
