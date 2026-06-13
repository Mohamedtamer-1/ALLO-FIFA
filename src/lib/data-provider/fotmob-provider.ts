import { db } from "@/db";
import {
  fotmobClient,
  mapFotMobStatus,
  parseScoreStr,
  extractIncidents,
  mapFotMobPosition,
  teamNameMatchesDbCode,
  type FotMobMatchDetails,
  type FotMobMatchSummary,
} from "@/lib/fotmob/client";
import { getWorldCup2026DateRange } from "@/lib/tournament";
import type {
  DataProvider,
  ExternalId,
  ProviderMatch,
  ProviderMatchDetails,
  ProviderMatchEvent,
  ProviderPlayerMatchStat,
  ProviderStandings,
} from "@/lib/data-provider/types";
import { buildTeamMapFromDb } from "@/lib/world-cup/ingest";

type DbTeam = { id: string; code: string | null; name: string; apiExternalId: number | null };

function resolveDbTeam(
  fotmobName: string,
  dbTeams: DbTeam[],
  teamMap: Map<string, string>
): { dbId: string; externalKey: string } | null {
  for (const t of dbTeams) {
    const code = (t.code ?? t.name.slice(0, 3)).toLowerCase();
    if (teamNameMatchesDbCode(fotmobName, code, t.name)) {
      const externalKey =
        [...teamMap.entries()].find(([, id]) => id === t.id)?.[0] ?? code;
      return { dbId: t.id, externalKey };
    }
  }
  return null;
}

function mapFotMobMatchToProvider(
  m: FotMobMatchSummary,
  dbTeams: DbTeam[],
  teamMap: Map<string, string>
): ProviderMatch | null {
  const home = resolveDbTeam(m.home.name, dbTeams, teamMap);
  const away = resolveDbTeam(m.away.name, dbTeams, teamMap);
  if (!home || !away) return null;

  const scoreFromStr = parseScoreStr(m.status.scoreStr);
  const homeScore = m.home.score ?? scoreFromStr.home;
  const awayScore = m.away.score ?? scoreFromStr.away;

  return {
    externalId: m.id,
    homeTeamExternalId: home.externalKey,
    awayTeamExternalId: away.externalKey,
    kickoffAt: m.status.utcTime ?? new Date().toISOString(),
    status: mapFotMobStatus(m),
    homeScore,
    awayScore,
    stage: "group",
    groupCode: null,
    round: null,
  };
}

function mapIncidentType(type?: string, card?: string): ProviderMatchEvent["type"] | null {
  const t = (type ?? "").toLowerCase();
  if (t.includes("goal") && t.includes("own")) return "own_goal";
  if (t.includes("pen") && t.includes("miss")) return "missed_penalty";
  if (t.includes("pen")) return "penalty_goal";
  if (t.includes("goal")) return "goal";
  if (t.includes("yellow") || card === "Yellow") return "yellow_card";
  if (t.includes("red") || card === "Red") return "red_card";
  return null;
}

function parseMinute(timeStr?: string, time?: number): number | null {
  if (typeof time === "number") return time;
  if (!timeStr) return null;
  const n = parseInt(timeStr.replace(/[^\d]/g, ""), 10);
  return Number.isNaN(n) ? null : n;
}

function mapDetailsToProvider(
  details: FotMobMatchDetails,
  teamMap: Map<string, string>,
  dbTeams: DbTeam[]
): ProviderMatchDetails {
  const home = resolveDbTeam(details.general.homeTeam.name, dbTeams, teamMap);
  const away = resolveDbTeam(details.general.awayTeam.name, dbTeams, teamMap);
  if (!home || !away) throw new Error("Could not map FotMob teams to database teams");

  const scoreStr = details.header?.status?.scoreStr;
  const parsed = parseScoreStr(scoreStr);
  const headerTeams = details.header?.teams ?? [];
  const homeScore = headerTeams[0]?.score ?? parsed.home;
  const awayScore = headerTeams[1]?.score ?? parsed.away;

  let status: ProviderMatch["status"] = "scheduled";
  if (details.header?.status?.cancelled) status = "cancelled";
  else if (details.header?.status?.finished) status = "finished";
  else if (details.header?.status?.started) status = "live";

  const events: ProviderMatchEvent[] = [];
  for (const [idx, inc] of extractIncidents(details).entries()) {
    const eventType = mapIncidentType(inc.type, inc.card);
    if (!eventType) continue;

    const teamExternalId = inc.isHome ? home.externalKey : away.externalKey;
    events.push({
      externalId: idx + 1,
      type: eventType,
      minute: parseMinute(inc.timeStr, inc.time),
      playerExternalId: inc.player?.id ?? null,
      assistPlayerExternalId: inc.assist?.id ?? null,
      teamExternalId,
    });
  }

  const playerStats: ProviderPlayerMatchStat[] = [];
  const lineups = details.content?.lineup?.lineups ?? [];

  for (const lineup of lineups) {
    const team = dbTeams.find((t) =>
      teamNameMatchesDbCode(lineup.teamName ?? "", (t.code ?? "").toLowerCase(), t.name)
    );
    if (!team) continue;

    const externalKey =
      [...teamMap.entries()].find(([, id]) => id === team.id)?.[0] ??
      (team.code ?? team.name).toLowerCase();

    const roster = [
      ...(lineup.starters ?? []).map((p) => ({ ...p, isStarting: true })),
      ...(lineup.subs ?? []).map((p) => ({ ...p, isStarting: false })),
      ...(lineup.players ?? []).map((p) => ({ ...p, isStarting: true })),
    ];

    for (const p of roster) {
      if (!p.id && !p.name) continue;
      playerStats.push({
        playerExternalId: p.id ?? p.name!,
        teamExternalId: externalKey,
        isStarting: p.isStarting ?? false,
        minutesPlayed: p.minutesPlayed ?? (status === "finished" ? 90 : 0),
        goals: p.goals ?? 0,
        assists: p.assists ?? 0,
        yellowCards: p.yellowCards ?? 0,
        redCards: p.redCards ?? 0,
        cleanSheet: false,
        position: mapFotMobPosition(p.positionId, p.position),
      });
    }
  }

  return {
    match: {
      externalId: parseInt(details.general.matchId, 10),
      homeTeamExternalId: home.externalKey,
      awayTeamExternalId: away.externalKey,
      kickoffAt: details.general.matchTimeUTCDate ?? new Date().toISOString(),
      status,
      homeScore,
      awayScore,
      stage: "group",
    },
    events,
    playerStats,
  };
}

export class FotMobProvider implements DataProvider {
  readonly name = "fotmob";

  async getMatches(): Promise<ProviderMatch[]> {
    const range = getWorldCup2026DateRange();
    const dbTeams = await db.query.teams.findMany();
    const teamMap = await buildTeamMapFromDb();

    const fotmobMatches = await fotmobClient.getWorldCupMatchesInRange(range.start, new Date());
    const mapped = fotmobMatches
      .map((m) => mapFotMobMatchToProvider(m, dbTeams, teamMap))
      .filter((m): m is ProviderMatch => m !== null);

    // Enrich stage/group from DB when FotMob payload lacks it
    const dbMatches = await db.query.matches.findMany({
      with: { homeTeam: true, awayTeam: true, stage: true, group: true },
    });

    return mapped.map((pm) => {
      const homeId = teamMap.get(String(pm.homeTeamExternalId));
      const awayId = teamMap.get(String(pm.awayTeamExternalId));
      const dbMatch = dbMatches.find(
        (m) =>
          m.homeTeamId === homeId &&
          m.awayTeamId === awayId &&
          Math.abs(new Date(pm.kickoffAt).getTime() - m.kickoffAt.getTime()) < 86_400_000
      );
      if (!dbMatch) return pm;
      return {
        ...pm,
        stage: dbMatch.stage?.stage ?? pm.stage,
        groupCode: dbMatch.group?.code ?? pm.groupCode,
        round: dbMatch.group ? `Group ${dbMatch.group.code}` : pm.round,
      };
    });
  }

  async getMatchDetails(matchExternalId: ExternalId): Promise<ProviderMatchDetails | null> {
    const matchId = typeof matchExternalId === "number" ? matchExternalId : parseInt(String(matchExternalId), 10);
    if (Number.isNaN(matchId)) return null;

    const dbTeams = await db.query.teams.findMany();
    const teamMap = await buildTeamMapFromDb();
    const details = await fotmobClient.getMatchDetails(matchId);
    return mapDetailsToProvider(details, teamMap, dbTeams);
  }

  async getStandings(): Promise<ProviderStandings> {
    const rows = await db.query.groupStandings.findMany({
      with: { group: true, team: true },
    });

    const byGroup = new Map<string, ProviderStandings["groups"][0]>();
    for (const row of rows) {
      const group = row.group;
      const team = row.team;
      const code = group?.code;
      if (!code || !group) continue;
      if (!byGroup.has(code)) {
        byGroup.set(code, { code, name: group.name, rows: [] });
      }
      byGroup.get(code)!.rows.push({
        groupCode: code,
        teamExternalId: team?.code?.toLowerCase() ?? row.teamId,
        position: row.position,
        played: row.played ?? 0,
        won: row.won ?? 0,
        drawn: row.drawn ?? 0,
        lost: row.lost ?? 0,
        goalsFor: row.goalsFor ?? 0,
        goalsAgainst: row.goalsAgainst ?? 0,
        goalDifference: row.goalDifference ?? 0,
        points: row.points ?? 0,
        isQualified: row.isQualified ?? false,
      });
    }

    return { groups: Array.from(byGroup.values()), knockoutQualifiers: [] };
  }
}
