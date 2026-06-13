import { db } from "@/db";
import {
  teams,
  players,
  matches,
  groups,
  groupStandings,
  tournamentStages,
  matchEvents,
  matchPlayerStats,
  stageQualifiers,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { resolveWinner } from "@/lib/predictions";
import type {
  ProviderGroup,
  ProviderMatch,
  ProviderMatchDetails,
  ProviderPlayer,
  ProviderStandings,
  ProviderTeam,
  ExternalId,
} from "@/lib/data-provider/types";
import { externalIdKey } from "@/lib/data-provider/types";
import { logUpdatedMatch, logUpdatedPlayerStats } from "./sync-logger";

export type IdMap = Map<string, string>;

export function normalizePosition(pos?: string | null): string | null {
  if (!pos) return null;
  const map: Record<string, string> = {
    G: "Goalkeeper",
    GK: "Goalkeeper",
    Goalkeeper: "Goalkeeper",
    D: "Defender",
    DF: "Defender",
    Defender: "Defender",
    M: "Midfielder",
    MF: "Midfielder",
    Midfielder: "Midfielder",
    F: "Forward",
    FW: "Forward",
    Forward: "Forward",
  };
  return map[pos] ?? pos;
}

export async function ensureTournamentStages() {
  const stageDefs = [
    { stage: "group" as const, displayName: "Group Stage", sortOrder: 1 },
    { stage: "round_of_32" as const, displayName: "Round of 32", sortOrder: 2 },
    { stage: "round_of_16" as const, displayName: "Round of 16", sortOrder: 3 },
    { stage: "quarter_final" as const, displayName: "Quarter-Finals", sortOrder: 4 },
    { stage: "semi_final" as const, displayName: "Semi-Finals", sortOrder: 5 },
    { stage: "third_place" as const, displayName: "Third Place", sortOrder: 6 },
    { stage: "final" as const, displayName: "Final", sortOrder: 7 },
  ];

  for (const s of stageDefs) {
    await db.insert(tournamentStages).values(s).onConflictDoNothing();
  }

  const all = await db.query.tournamentStages.findMany();
  return Object.fromEntries(all.map((s) => [s.stage, s.id]));
}

function extId(id: ExternalId): number | null {
  const n = typeof id === "number" ? id : parseInt(String(id), 10);
  return Number.isNaN(n) ? null : n;
}

export async function ingestTeams(data: ProviderTeam[]): Promise<IdMap> {
  const map: IdMap = new Map();

  for (const t of data) {
    const apiId = extId(t.externalId);
    const values = {
      apiExternalId: apiId,
      name: t.name,
      code: t.code,
      flagUrl: t.flagUrl,
    };

    let teamId: string;
    if (apiId !== null) {
      const [row] = await db
        .insert(teams)
        .values(values)
        .onConflictDoUpdate({
          target: teams.apiExternalId,
          set: { name: t.name, code: t.code, flagUrl: t.flagUrl },
        })
        .returning({ id: teams.id });
      teamId = row.id;
    } else {
      const existing = await db.query.teams.findFirst({ where: eq(teams.code, t.code ?? t.name) });
      if (existing) {
        await db.update(teams).set({ name: t.name, flagUrl: t.flagUrl }).where(eq(teams.id, existing.id));
        teamId = existing.id;
      } else {
        const [row] = await db.insert(teams).values({ ...values, code: t.code ?? t.name.slice(0, 3).toUpperCase() }).returning({ id: teams.id });
        teamId = row.id;
      }
    }

    map.set(externalIdKey(t.externalId), teamId);
  }

  return map;
}

export async function ingestGroups(data: ProviderGroup[], teamMap: IdMap): Promise<IdMap> {
  const groupMap: IdMap = new Map();

  for (const g of data) {
    const [group] = await db
      .insert(groups)
      .values({ code: g.code, name: g.name })
      .onConflictDoUpdate({ target: groups.code, set: { name: g.name } })
      .returning({ id: groups.id });

    groupMap.set(g.code, group.id);

    for (const teamExtId of g.teamExternalIds) {
      const teamId = teamMap.get(externalIdKey(teamExtId));
      if (teamId) {
        await db.update(teams).set({ groupId: group.id }).where(eq(teams.id, teamId));
      }
    }
  }

  return groupMap;
}

export async function ingestGroupsFromTeams(data: ProviderTeam[], teamMap: IdMap): Promise<IdMap> {
  const byGroup = new Map<string, ExternalId[]>();
  for (const t of data) {
    if (!t.groupCode) continue;
    if (!byGroup.has(t.groupCode)) byGroup.set(t.groupCode, []);
    byGroup.get(t.groupCode)!.push(t.externalId);
  }

  const groupsData: ProviderGroup[] = Array.from(byGroup.entries()).map(([code, ids]) => ({
    code,
    name: `Group ${code}`,
    teamExternalIds: ids,
  }));

  return ingestGroups(groupsData, teamMap);
}

export async function ingestPlayers(data: ProviderPlayer[], teamMap: IdMap): Promise<number> {
  let count = 0;

  for (const p of data) {
    const teamId = teamMap.get(externalIdKey(p.teamExternalId));
    if (!teamId) continue;

    const apiId = extId(p.externalId);
    const position = normalizePosition(p.position);

    const jerseyNumber = p.jerseyNumber ?? null;

    if (apiId !== null) {
      await db
        .insert(players)
        .values({
          apiExternalId: apiId,
          teamId,
          name: p.name,
          position,
          jerseyNumber,
          photoUrl: p.photoUrl,
        })
        .onConflictDoUpdate({
          target: players.apiExternalId,
          set: { name: p.name, position, jerseyNumber, photoUrl: p.photoUrl, teamId },
        });
    } else {
      const existing = await db.query.players.findFirst({
        where: and(eq(players.teamId, teamId), eq(players.name, p.name)),
      });
      if (existing) {
        await db
          .update(players)
          .set({ position, jerseyNumber, photoUrl: p.photoUrl })
          .where(eq(players.id, existing.id));
      } else {
        await db.insert(players).values({
          teamId,
          name: p.name,
          position,
          jerseyNumber,
          photoUrl: p.photoUrl,
        });
      }
    }
    count++;
  }

  return count;
}

export async function ingestMatches(
  data: ProviderMatch[],
  stages: Record<string, string>,
  teamMap: IdMap,
  groupMap: IdMap
): Promise<number> {
  let count = 0;

  for (const m of data) {
    const homeId = teamMap.get(externalIdKey(m.homeTeamExternalId));
    const awayId = teamMap.get(externalIdKey(m.awayTeamExternalId));
    if (!homeId || !awayId) continue;

    const stageId = stages[m.stage] ?? stages.group;
    const groupId = m.groupCode ? groupMap.get(m.groupCode) ?? null : null;
    const winnerTeamId = resolveWinner(m.homeScore ?? null, m.awayScore ?? null, homeId, awayId);
    const apiId = extId(m.externalId);

    const values = {
      apiExternalId: apiId,
      stageId,
      groupId,
      homeTeamId: homeId,
      awayTeamId: awayId,
      kickoffAt: new Date(m.kickoffAt),
      status: m.status,
      homeScore: m.homeScore ?? null,
      awayScore: m.awayScore ?? null,
      winnerTeamId,
      lastSyncedAt: new Date(),
    };

    if (apiId !== null) {
      await db.insert(matches).values(values).onConflictDoUpdate({
        target: matches.apiExternalId,
        set: { ...values, updatedAt: new Date() },
      });
    } else {
      const existing = await db.query.matches.findFirst({
        where: and(eq(matches.homeTeamId, homeId), eq(matches.awayTeamId, awayId), eq(matches.kickoffAt, new Date(m.kickoffAt))),
      });
      if (existing) {
        await db.update(matches).set({ ...values, updatedAt: new Date() }).where(eq(matches.id, existing.id));
      } else {
        await db.insert(matches).values(values);
      }
    }
    count++;
  }

  return count;
}

async function resolvePlayerId(
  playerExternalId: ExternalId,
  teamId: string,
  name?: string,
  position?: string | null
): Promise<string | null> {
  const apiId = extId(playerExternalId);
  if (apiId !== null) {
    let player = await db.query.players.findFirst({ where: eq(players.apiExternalId, apiId) });
    if (!player) {
      const [created] = await db
        .insert(players)
        .values({ apiExternalId: apiId, teamId, name: name ?? "Unknown", position: normalizePosition(position) })
        .returning();
      player = created;
    }
    return player.id;
  }
  return null;
}

export async function ingestMatchDetails(
  dbMatchId: string,
  details: ProviderMatchDetails,
  teamMap: IdMap
): Promise<{ events: number; playerStats: number }> {
  const m = details.match;
  const homeId = teamMap.get(externalIdKey(m.homeTeamExternalId));
  const awayId = teamMap.get(externalIdKey(m.awayTeamExternalId));

  if (homeId && awayId) {
    const winnerTeamId = resolveWinner(m.homeScore ?? null, m.awayScore ?? null, homeId, awayId);
    await db
      .update(matches)
      .set({
        status: m.status,
        homeScore: m.homeScore ?? null,
        awayScore: m.awayScore ?? null,
        winnerTeamId,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(matches.id, dbMatchId));
  }

  await db.delete(matchEvents).where(eq(matchEvents.matchId, dbMatchId));
  let eventCount = 0;

  for (const [idx, e] of details.events.entries()) {
    const teamId = e.teamExternalId ? teamMap.get(externalIdKey(e.teamExternalId)) : null;
    const playerId = e.playerExternalId && teamId
      ? await resolvePlayerId(e.playerExternalId, teamId)
      : null;
    const assistPlayerId = e.assistPlayerExternalId && teamId
      ? await resolvePlayerId(e.assistPlayerExternalId, teamId)
      : null;

    const apiEventId = e.externalId ? extId(`${e.externalId}`.replace(/\D/g, "").slice(0, 9)) ?? idx + 1 : idx + 1;

    await db.insert(matchEvents).values({
      matchId: dbMatchId,
      apiExternalId: apiEventId,
      eventType: e.type,
      minute: e.minute ?? null,
      playerId,
      assistPlayerId,
      teamId,
      detail: e.detail ?? null,
    });
    eventCount++;
  }

  await db.delete(matchPlayerStats).where(eq(matchPlayerStats.matchId, dbMatchId));
  let statCount = 0;

  for (const stat of details.playerStats) {
    const teamId = teamMap.get(externalIdKey(stat.teamExternalId));
    if (!teamId) continue;

    const playerId = await resolvePlayerId(stat.playerExternalId, teamId, undefined, stat.position);
    if (!playerId) continue;

    if (stat.position) {
      await db.update(players).set({ position: normalizePosition(stat.position) }).where(eq(players.id, playerId));
    }

    await db.insert(matchPlayerStats).values({
      matchId: dbMatchId,
      playerId,
      teamId,
      isStarting: stat.isStarting,
      minutesPlayed: stat.minutesPlayed,
      goals: stat.goals,
      assists: stat.assists,
      yellowCards: stat.yellowCards,
      redCards: stat.redCards,
      cleanSheet: stat.cleanSheet,
      syncedAt: new Date(),
    });
    statCount++;
  }

  const dbMatch = await db.query.matches.findFirst({
    where: eq(matches.id, dbMatchId),
    with: { homeTeam: true, awayTeam: true },
  });

  if (dbMatch) {
    logUpdatedMatch(
      `${dbMatch.homeTeam.name} vs ${dbMatch.awayTeam.name}`,
      `${m.homeScore ?? "-"}-${m.awayScore ?? "-"} | ${eventCount} events`
    );
    logUpdatedPlayerStats(statCount);
  }

  return { events: eventCount, playerStats: statCount };
}

export async function ingestStandings(data: ProviderStandings, teamMap: IdMap): Promise<number> {
  let count = 0;

  for (const group of data.groups) {
    const [dbGroup] = await db
      .insert(groups)
      .values({ code: group.code, name: group.name })
      .onConflictDoUpdate({ target: groups.code, set: { name: group.name } })
      .returning();

    await db.delete(groupStandings).where(eq(groupStandings.groupId, dbGroup.id));

    for (const row of group.rows) {
      const teamId = teamMap.get(externalIdKey(row.teamExternalId));
      if (!teamId) continue;

      await db.update(teams).set({ groupId: dbGroup.id }).where(eq(teams.id, teamId));

      await db
        .insert(groupStandings)
        .values({
          groupId: dbGroup.id,
          teamId,
          position: row.position,
          played: row.played,
          won: row.won,
          drawn: row.drawn,
          lost: row.lost,
          goalsFor: row.goalsFor,
          goalsAgainst: row.goalsAgainst,
          goalDifference: row.goalDifference,
          points: row.points,
          isQualified: row.isQualified,
          syncedAt: new Date(),
        });

      if (!row.isQualified && row.played >= 3) {
        await db.update(teams).set({ isEliminated: true }).where(eq(teams.id, teamId));
      }

      count++;
    }
  }

  return count;
}

export async function buildTeamMapFromDb(): Promise<IdMap> {
  const all = await db.query.teams.findMany();
  const map: IdMap = new Map();
  for (const t of all) {
    if (t.apiExternalId) map.set(String(t.apiExternalId), t.id);
    if (t.code) map.set(t.code.toLowerCase(), t.id);
    map.set(t.code ?? t.name, t.id);
    map.set(t.name.toLowerCase(), t.id);
  }
  return map;
}

export async function buildGroupMapFromDb(): Promise<IdMap> {
  const all = await db.query.groups.findMany();
  return new Map(all.map((g) => [g.code, g.id]));
}
