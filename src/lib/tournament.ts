/** Shared 2026 World Cup tournament constants and query filters. */

export const WORLD_CUP_2026_SEASON = 2026;

/** Inclusive tournament window (UTC). */
export const WORLD_CUP_2026_START = new Date("2026-06-11T00:00:00.000Z");
export const WORLD_CUP_2026_END = new Date("2026-07-20T23:59:59.999Z");

export function getTournamentSeason(): number {
  return parseInt(process.env.WORLD_CUP_SEASON ?? String(WORLD_CUP_2026_SEASON), 10);
}

export function isWorldCup2026Kickoff(kickoffAt: Date): boolean {
  return kickoffAt >= WORLD_CUP_2026_START && kickoffAt <= WORLD_CUP_2026_END;
}

export function getWorldCup2026DateRange() {
  return { start: WORLD_CUP_2026_START, end: WORLD_CUP_2026_END };
}
