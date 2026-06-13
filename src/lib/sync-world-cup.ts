import { db } from "@/db";
import {
  teams,
  players,
  matches,
  groups,
  groupStandings,
  tournamentStages,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  fetchWorldCupTeams,
  fetchWorldCupFixtures,
  fetchTeamSquad,
  fetchStandings,
  mapApiStatus,
  mapRoundToStage,
  extractGroupCode,
  isApiConfigured,
  getWorldCupSeason,
  ApiFootballError,
} from "@/lib/api-football";
import { resolveWinner } from "@/lib/predictions";

function getSeason() {
  return getWorldCupSeason();
}

export async function syncWorldCupData() {
  if (!isApiConfigured()) {
    throw new Error(
      "API_FOOTBALL_KEY is not set. Get a free key at https://www.api-football.com and add it to .env"
    );
  }

  const stages = await ensureStages();
  const teamMap = await syncTeams();
  const groupMap = await syncGroupsAndStandings(teamMap);
  const matchCount = await syncFixtures(stages, teamMap, groupMap);

  let playerCount = 0;
  if (process.env.SKIP_PLAYER_SYNC !== "true") {
    playerCount = await syncPlayers(teamMap);
  }

  return {
    teams: teamMap.size,
    groups: groupMap.size,
    matches: matchCount,
    players: playerCount,
  };
}

async function ensureStages() {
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

  const allStages = await db.query.tournamentStages.findMany();
  return Object.fromEntries(allStages.map((s) => [s.stage, s.id]));
}

async function syncTeams() {
  const apiTeams = await fetchWorldCupTeams(getSeason());
  const teamMap = new Map<number, string>();

  for (const entry of apiTeams) {
    const t = entry.team;
    const [upserted] = await db
      .insert(teams)
      .values({
        apiExternalId: t.id,
        name: t.name,
        code: t.code,
        flagUrl: t.logo,
      })
      .onConflictDoUpdate({
        target: teams.apiExternalId,
        set: {
          name: t.name,
          code: t.code,
          flagUrl: t.logo,
        },
      })
      .returning();

    teamMap.set(t.id, upserted.id);
  }

  return teamMap;
}

async function syncGroupsAndStandings(teamMap: Map<number, string>) {
  const standings = await fetchStandings(getSeason());
  const groupMap = new Map<string, string>();

  for (const groupData of standings) {
    const code = groupData.group.replace(/^Group\s+/i, "").trim();
    const [group] = await db
      .insert(groups)
      .values({ code, name: `Group ${code}` })
      .onConflictDoUpdate({
        target: groups.code,
        set: { name: `Group ${code}` },
      })
      .returning();

    groupMap.set(code, group.id);

    for (const row of groupData.table) {
      const teamId = teamMap.get(row.team.id);
      if (!teamId) continue;

      await db
        .update(teams)
        .set({ groupId: group.id })
        .where(eq(teams.id, teamId));

      await db
        .insert(groupStandings)
        .values({
          groupId: group.id,
          teamId,
          position: row.rank,
          played: row.all.played,
          won: row.all.win,
          drawn: row.all.draw,
          lost: row.all.lose,
          goalsFor: row.all.goals.for,
          goalsAgainst: row.all.goals.against,
          goalDifference: row.goalsDiff,
          points: row.points,
          isQualified: row.rank <= 2,
          syncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [groupStandings.groupId, groupStandings.teamId],
          set: {
            position: row.rank,
            played: row.all.played,
            won: row.all.win,
            drawn: row.all.draw,
            lost: row.all.lose,
            goalsFor: row.all.goals.for,
            goalsAgainst: row.all.goals.against,
            goalDifference: row.goalsDiff,
            points: row.points,
            isQualified: row.rank <= 2,
            syncedAt: new Date(),
          },
        });
    }
  }

  return groupMap;
}

async function syncFixtures(
  stages: Record<string, string>,
  teamMap: Map<number, string>,
  groupMap: Map<string, string>
) {
  const fixtures = await fetchWorldCupFixtures(getSeason());
  let count = 0;

  for (const fixture of fixtures) {
    const homeId = teamMap.get(fixture.teams.home.id);
    const awayId = teamMap.get(fixture.teams.away.id);
    if (!homeId || !awayId) continue;

    const stageKey = mapRoundToStage(fixture.league.round);
    const stageId = stages[stageKey] ?? stages.group;
    const groupCode = extractGroupCode(fixture.league.round);
    const groupId = groupCode ? groupMap.get(groupCode) : null;

    const status = mapApiStatus(fixture.fixture.status.short);
    const homeScore = fixture.goals.home;
    const awayScore = fixture.goals.away;
    const winnerTeamId = resolveWinner(homeScore, awayScore, homeId, awayId);

    await db
      .insert(matches)
      .values({
        apiExternalId: fixture.fixture.id,
        stageId,
        groupId,
        homeTeamId: homeId,
        awayTeamId: awayId,
        kickoffAt: new Date(fixture.fixture.date),
        status,
        homeScore,
        awayScore,
        winnerTeamId,
        lastSyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: matches.apiExternalId,
        set: {
          stageId,
          groupId,
          kickoffAt: new Date(fixture.fixture.date),
          status,
          homeScore,
          awayScore,
          winnerTeamId,
          lastSyncedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    count++;
  }

  return count;
}

async function syncPlayers(teamMap: Map<number, string>) {
  let count = 0;

  for (const [apiTeamId, dbTeamId] of teamMap) {
    try {
      const squads = await fetchTeamSquad(apiTeamId);
      const squad = squads[0];
      if (!squad?.players) continue;

      for (const p of squad.players) {
        await db
          .insert(players)
          .values({
            apiExternalId: p.id,
            teamId: dbTeamId,
            name: p.name,
            position: p.position,
            photoUrl: p.photo,
          })
          .onConflictDoUpdate({
            target: players.apiExternalId,
            set: {
              name: p.name,
              position: p.position,
              photoUrl: p.photo,
              teamId: dbTeamId,
            },
          });
        count++;
      }
    } catch (err) {
      console.warn(`   ⚠ Skipped squad for team ${apiTeamId}:`, err instanceof Error ? err.message : err);
    }

    await sleep(700);
  }

  return count;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function syncAllFixturesFromApi() {
  if (!isApiConfigured()) return { synced: 0 };

  const stages = await ensureStages();
  const teamRecords = await db.query.teams.findMany();
  const teamMap = new Map(
    teamRecords.filter((t) => t.apiExternalId).map((t) => [t.apiExternalId!, t.id])
  );
  const groupRecords = await db.query.groups.findMany();
  const groupMap = new Map(groupRecords.map((g) => [g.code, g.id]));

  const count = await syncFixtures(stages, teamMap, groupMap);
  return { synced: count };
}
