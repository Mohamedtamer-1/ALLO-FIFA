import {
  fetchWorldCupFixtures,
  fetchWorldCupTeams,
  fetchTeamSquad,
  fetchStandings,
  fetchFixtureEvents,
  fetchFixtureLineups,
  fetchFixturePlayerStats,
  mapApiStatus,
  mapRoundToStage,
  extractGroupCode,
  isApiConfigured,
  getWorldCupSeason,
} from "@/lib/api-football";
import type {
  DataProvider,
  ProviderMatch,
  ProviderMatchDetails,
  ProviderMatchEvent,
  ProviderPlayer,
  ProviderPlayerMatchStat,
  ProviderStandings,
  ProviderTeam,
  ExternalId,
} from "./types";

function toNumId(id: ExternalId): number {
  return typeof id === "number" ? id : parseInt(String(id), 10);
}

function mapFixture(f: Awaited<ReturnType<typeof fetchWorldCupFixtures>>[0]): ProviderMatch {
  return {
    externalId: f.fixture.id,
    homeTeamExternalId: f.teams.home.id,
    awayTeamExternalId: f.teams.away.id,
    kickoffAt: f.fixture.date,
    status: mapApiStatus(f.fixture.status.short),
    homeScore: f.goals.home,
    awayScore: f.goals.away,
    stage: mapRoundToStage(f.league.round),
    groupCode: extractGroupCode(f.league.round),
    round: f.league.round ?? null,
  };
}

export class ApiFootballProvider implements DataProvider {
  readonly name = "api-football";

  private season() {
    return getWorldCupSeason();
  }

  async getMatches(season?: number): Promise<ProviderMatch[]> {
    if (!isApiConfigured()) return [];
    const fixtures = await fetchWorldCupFixtures(season ?? this.season());
    return fixtures.map(mapFixture);
  }

  async getTeams(season?: number): Promise<ProviderTeam[]> {
    if (!isApiConfigured()) return [];
    const apiTeams = await fetchWorldCupTeams(season ?? this.season());
    return apiTeams.map((t) => ({
      externalId: t.team.id,
      name: t.team.name,
      code: t.team.code,
      flagUrl: t.team.logo,
    }));
  }

  async getPlayers(season?: number): Promise<ProviderPlayer[]> {
    if (!isApiConfigured()) return [];
    const apiTeams = await fetchWorldCupTeams(season ?? this.season());
    const all: ProviderPlayer[] = [];

    for (const entry of apiTeams) {
      const squads = await fetchTeamSquad(entry.team.id);
      const squad = squads[0];
      if (!squad?.players) continue;

      for (const p of squad.players) {
        all.push({
          externalId: p.id,
          teamExternalId: entry.team.id,
          name: p.name,
          position: p.position,
          photoUrl: p.photo,
        });
      }
      await sleep(600);
    }

    return all;
  }

  async getMatchDetails(matchExternalId: ExternalId): Promise<ProviderMatchDetails | null> {
    if (!isApiConfigured()) return null;

    const fixtureId = toNumId(matchExternalId);
    const fixtures = await fetchWorldCupFixtures(this.season());
    const fixture = fixtures.find((f) => f.fixture.id === fixtureId);
    if (!fixture) return null;

    const events = await this.mapEvents(fixtureId);
    const playerStats = await this.mapPlayerStats(fixtureId, fixture);

    return {
      match: mapFixture(fixture),
      events,
      playerStats,
    };
  }

  async getStandings(season?: number): Promise<ProviderStandings> {
    if (!isApiConfigured()) return { groups: [], knockoutQualifiers: [] };

    const raw = await fetchStandings(season ?? this.season());
    const groups = raw.map((g) => {
      const code = g.group.replace(/^Group\s+/i, "").trim();
      return {
        code,
        name: `Group ${code}`,
        rows: g.table.map((row) => ({
          groupCode: code,
          teamExternalId: row.team.id,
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
        })),
      };
    });

    return { groups, knockoutQualifiers: [] };
  }

  private async mapEvents(fixtureId: number): Promise<ProviderMatchEvent[]> {
    const events = await fetchFixtureEvents(fixtureId);
    return events
      .filter((e) => ["Goal", "Card"].includes(e.type))
      .map((e, idx) => {
        let type: ProviderMatchEvent["type"] = "goal";
        if (e.type === "Goal") {
          type = e.detail === "Penalty" ? "penalty_goal" : "goal";
        } else if (e.detail === "Red Card") {
          type = "red_card";
        } else {
          type = "yellow_card";
        }

        return {
          externalId: `${fixtureId}-${idx}-${e.time.elapsed}`,
          type,
          minute: e.time.elapsed,
          playerExternalId: e.player?.id ?? null,
          assistPlayerExternalId: e.assist?.id ?? null,
          teamExternalId: e.team?.id ?? null,
          detail: e as unknown as Record<string, unknown>,
        };
      });
  }

  private async mapPlayerStats(
    fixtureId: number,
    fixture: Awaited<ReturnType<typeof fetchWorldCupFixtures>>[0]
  ): Promise<ProviderPlayerMatchStat[]> {
    const [lineups, playerStats] = await Promise.all([
      fetchFixtureLineups(fixtureId),
      fetchFixturePlayerStats(fixtureId),
    ]);

    const starters = new Set<number>();
    for (const lineup of lineups) {
      for (const p of lineup.startXI ?? []) {
        starters.add(p.player.id);
      }
    }

    const stats: ProviderPlayerMatchStat[] = [];
    const homeId = fixture.teams.home.id;
    const awayId = fixture.teams.away.id;
    const homeScore = fixture.goals.home ?? 0;
    const awayScore = fixture.goals.away ?? 0;

    for (const teamBlock of playerStats) {
      const teamId = teamBlock.team.id;
      const conceded = teamId === homeId ? awayScore : homeScore;

      for (const entry of teamBlock.players) {
        const stat = entry.statistics[0];
        if (!stat) continue;

        const isGk = stat.games.position === "G";
        const cleanSheet = isGk && conceded === 0 && (stat.games.minutes ?? 0) > 0;

        stats.push({
          playerExternalId: entry.player.id,
          teamExternalId: teamId,
          isStarting: starters.has(entry.player.id),
          minutesPlayed: stat.games.minutes ?? 0,
          goals: stat.goals.total ?? 0,
          assists: stat.goals.assists ?? 0,
          yellowCards: stat.cards.yellow ?? 0,
          redCards: stat.cards.red ?? 0,
          cleanSheet,
          position: stat.games.position,
        });
      }
    }

    return stats;
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
