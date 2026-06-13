import { db } from "@/db";
import { users, matches, matchPredictions, teams, tournamentStages, players } from "@/db/schema";
import { eq, desc, asc, and, gte, lte, sql, isNotNull } from "drizzle-orm";
import { isPredictionLocked } from "@/lib/predictions";
import { getWorldCup2026DateRange, getTournamentSeason } from "@/lib/tournament";

function is2026Match(kickoffAt: Date): boolean {
  if (getTournamentSeason() !== 2026) return true;
  const { start, end } = getWorldCup2026DateRange();
  return kickoffAt >= start && kickoffAt <= end;
}

export async function getLeaderboard(limit = 50, offset = 0) {
  return db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      image: users.image,
      totalPoints: users.totalPoints,
      matchPoints: users.matchPoints,
      tournamentPoints: users.tournamentPoints,
      lastScoreAt: users.lastScoreAt,
    })
    .from(users)
    .where(sql`${users.username} IS NOT NULL`)
    .orderBy(desc(users.totalPoints), asc(users.lastScoreAt))
    .limit(limit)
    .offset(offset);
}

export async function getUserRank(userId: string): Promise<number | null> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user?.username) return null;

  const ranked = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`${users.username} IS NOT NULL`)
    .orderBy(desc(users.totalPoints), asc(users.lastScoreAt));

  const index = ranked.findIndex((u) => u.id === userId);
  return index >= 0 ? index + 1 : null;
}

export async function getMatches(filters?: {
  stage?: string;
  status?: string;
  groupId?: string;
}) {
  const allMatches = await db.query.matches.findMany({
    with: {
      homeTeam: true,
      awayTeam: true,
      stage: true,
      group: true,
    },
    orderBy: [asc(matches.kickoffAt)],
  });

  return allMatches.filter((m) => {
    if (!is2026Match(m.kickoffAt)) return false;
    if (filters?.stage && m.stage?.stage !== filters.stage) return false;
    if (filters?.status && m.status !== filters.status) return false;
    if (filters?.groupId && m.groupId !== filters.groupId) return false;
    return true;
  });
}

export async function getMatchById(id: string) {
  const match = await db.query.matches.findFirst({
    where: eq(matches.id, id),
    with: {
      homeTeam: true,
      awayTeam: true,
      stage: true,
      group: true,
      events: {
        with: { player: true },
        orderBy: (events, { asc }) => [asc(events.minute)],
      },
    },
  });
  if (match && !is2026Match(match.kickoffAt)) return undefined;
  return match;
}

export async function getUpcomingMatches(userId: string, limit = 5) {
  const now = new Date();
  const { start, end } = getWorldCup2026DateRange();
  const allMatches = await db.query.matches.findMany({
    where: and(
      gte(matches.kickoffAt, now),
      gte(matches.kickoffAt, start),
      lte(matches.kickoffAt, end),
      eq(matches.status, "scheduled")
    ),
    with: {
      homeTeam: true,
      awayTeam: true,
      stage: true,
    },
    orderBy: [asc(matches.kickoffAt)],
    limit: limit * 2,
  });

  const userPredictions = await db.query.matchPredictions.findMany({
    where: eq(matchPredictions.userId, userId),
  });
  const predictedMatchIds = new Set(userPredictions.map((p) => p.matchId));

  return allMatches
    .filter((m) => !isPredictionLocked(m.kickoffAt, m.status))
    .slice(0, limit)
    .map((m) => ({
      ...m,
      hasPrediction: predictedMatchIds.has(m.id),
      isLocked: isPredictionLocked(m.kickoffAt, m.status),
    }));
}

export async function getRecentScoredPredictions(userId: string, limit = 5) {
  return db.query.matchPredictions.findMany({
    where: and(eq(matchPredictions.userId, userId), eq(matchPredictions.isScored, true)),
    with: {
      match: {
        with: {
          homeTeam: true,
          awayTeam: true,
          stage: true,
        },
      },
    },
    orderBy: [desc(matchPredictions.updatedAt)],
    limit,
  });
}

export async function getUserStats(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;

  const rank = await getUserRank(userId);
  const predictionCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(matchPredictions)
    .where(eq(matchPredictions.userId, userId));

  return {
    ...user,
    rank,
    predictionCount: Number(predictionCount[0]?.count ?? 0),
  };
}

export async function getAllTeams() {
  const all = await db.query.teams.findMany({
    with: { group: true },
    orderBy: [asc(teams.name)],
  });
  // Teams belong to the active 2026 tournament after cleanup/seed
  return all;
}

export async function getAllGroups() {
  return db.query.groups.findMany({
    orderBy: (groups, { asc }) => [asc(groups.code)],
  });
}

export async function getPlayersByTeam(teamId: string) {
  return db.query.players.findMany({
    where: eq(players.teamId, teamId),
    orderBy: [asc(players.name)],
  });
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        isNotNull(users.username),
        sql`lower(${users.username}) = ${username.toLowerCase()}`
      )
    )
    .limit(1);

  return existing.length === 0;
}
