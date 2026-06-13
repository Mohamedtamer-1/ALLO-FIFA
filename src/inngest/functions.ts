import { inngest } from "./client";
import { lockDuePredictions } from "@/lib/scoring";
import { runDailyResultsSync } from "@/lib/world-cup/seed-and-sync";

/** Lock predictions every minute (15-min pre-kickoff rule, Egypt Time display). */
export const lockPredictionsJob = inngest.createFunction(
  { id: "lock-predictions", name: "Lock Due Predictions" },
  { cron: "* * * * *" },
  async () => {
    const locked = await lockDuePredictions();
    return { locked };
  }
);

/**
 * Daily results sync — fetches live scores from FotMob (or configured provider),
 * updates match stats, and triggers scoreMatch() / scoreTournamentStage().
 */
export const dailyResultsSyncJob = inngest.createFunction(
  {
    id: "daily-results-sync",
    name: "Daily World Cup Results Sync",
    retries: 3,
  },
  { cron: process.env.SYNC_CRON ?? "30 23 * * *" },
  async () => {
    const result = await runDailyResultsSync();
    return result;
  }
);

export const functions = [lockPredictionsJob, dailyResultsSyncJob];
