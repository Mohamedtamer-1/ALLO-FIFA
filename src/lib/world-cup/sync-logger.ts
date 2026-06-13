import { eq } from "drizzle-orm";
import { db } from "@/db";
import { syncLogs } from "@/db/schema";

export type SyncJobType =
  | "daily_results"
  | "full_seed"
  | "json_import"
  | "csv_import"
  | "standings_update"
  | "fotmob_sync"
  | "tournament_cleanup";

export async function startSyncLog(jobType: SyncJobType) {
  const [log] = await db
    .insert(syncLogs)
    .values({ jobType, status: "running", startedAt: new Date() })
    .returning({ id: syncLogs.id });
  return log.id;
}

export async function completeSyncLog(
  logId: string,
  status: "success" | "failed" | "partial",
  message: string,
  metadata?: Record<string, unknown> | object
) {
  await db
    .update(syncLogs)
    .set({
      status,
      message,
      metadata,
      completedAt: new Date(),
    })
    .where(eq(syncLogs.id, logId));

  const prefix = status === "success" ? "✅" : status === "partial" ? "⚠️" : "❌";
  console.log(`${prefix} [${status.toUpperCase()}] ${message}`);
  if (metadata) {
    console.log("   Details:", JSON.stringify(metadata, null, 2));
  }
}

/** Append a descriptive error to the active sync log metadata. */
export async function appendSyncError(logId: string, error: string, context?: Record<string, unknown>) {
  const existing = await db.query.syncLogs.findFirst({ where: eq(syncLogs.id, logId) });
  const metadata = (existing?.metadata as Record<string, unknown> | null) ?? {};
  const errors = Array.isArray(metadata.errors) ? [...metadata.errors] : [];
  errors.push({ error, at: new Date().toISOString(), ...context });

  await db
    .update(syncLogs)
    .set({ metadata: { ...metadata, errors }, status: "partial" })
    .where(eq(syncLogs.id, logId));

  console.error(`❌ Sync error: ${error}`);
}

export function logInfo(message: string) {
  console.log(`ℹ️  ${message}`);
}

export function logUpdatedMatch(matchLabel: string, detail: string) {
  console.log(`   ↳ Match updated: ${matchLabel} — ${detail}`);
}

export function logUpdatedPlayerStats(count: number) {
  console.log(`   ↳ Player statistics updated: ${count} records`);
}
