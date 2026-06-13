import { PREDICTION_LOCK_MINUTES } from "./constants";
import { toUtcInstant } from "./datetime";

export function getPredictionLockAt(kickoffAt: Date | string): Date {
  const kickoff = toUtcInstant(kickoffAt);
  return new Date(kickoff.getTime() - PREDICTION_LOCK_MINUTES * 60 * 1000);
}

/**
 * Predictions lock 15 minutes before kickoff (computed on the UTC instant).
 * Kickoff is displayed in Africa/Cairo but locking uses the same absolute instant.
 */
export function isPredictionLocked(
  kickoffAt: Date | string,
  status: string,
  now: Date = new Date()
): boolean {
  if (status !== "scheduled") return true;
  const kickoff = toUtcInstant(kickoffAt);
  if (Number.isNaN(kickoff.getTime())) return true;
  return now.getTime() >= getPredictionLockAt(kickoff).getTime();
}

export function getTimeUntilLock(kickoffAt: Date | string, now: Date = new Date()): number {
  const lockAt = getPredictionLockAt(kickoffAt);
  return Math.max(0, lockAt.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "Locked";

  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function resolveWinner(
  homeScore: number | null,
  awayScore: number | null,
  homeTeamId: string,
  awayTeamId: string
): string | null {
  if (homeScore === null || awayScore === null) return null;
  if (homeScore > awayScore) return homeTeamId;
  if (awayScore > homeScore) return awayTeamId;
  return null;
}

export function intersection<T>(a: T[], b: T[]): T[] {
  const setB = new Set(b);
  return a.filter((item) => setB.has(item));
}
