import { formatInTimeZone } from "date-fns-tz";

/** Application display and prediction-lock reference timezone. */
export const APP_TIMEZONE = "Africa/Cairo";

export const APP_TIMEZONE_LABEL = "Egypt Time (CAT)";

/**
 * Normalize any persisted kickoff value to a UTC instant.
 * Postgres `timestamp` values are stored and read as UTC instants via Drizzle.
 */
export function toUtcInstant(value: Date | string): Date {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid kickoff timestamp: ${value}`);
  }
  return parsed;
}

/** Format kickoff for UI — always shown in Egypt time regardless of server/client locale. */
export function formatKickoffDisplay(value: Date | string, pattern = "MMM d, HH:mm"): string {
  return formatInTimeZone(toUtcInstant(value), APP_TIMEZONE, pattern);
}

export function formatKickoffWithZone(value: Date | string): string {
  return `${formatKickoffDisplay(value)} ${APP_TIMEZONE_LABEL}`;
}

export function formatLockTimeDisplay(value: Date | string): string {
  return formatKickoffDisplay(value, "MMM d, HH:mm");
}
