import fs from "fs";
import path from "path";
import type {
  DataProvider,
  ProviderGroup,
  ProviderMatch,
  ProviderMatchDetails,
  ProviderPlayer,
  ProviderStandings,
  ProviderTeam,
  MatchStatus,
} from "./types";

const DEFAULT_DIR = path.join(process.cwd(), "data", "world-cup");

function parseCsv(content: string): Record<string, string>[] {
  const lines = content.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] ?? "";
    });
    return row;
  });
}

function readCsvFile(dir: string, filename: string): Record<string, string>[] {
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) return [];
  return parseCsv(fs.readFileSync(filePath, "utf-8"));
}

export class CsvDataProvider implements DataProvider {
  readonly name = "csv";
  private dir: string;

  constructor(dir?: string) {
    this.dir = dir ?? DEFAULT_DIR;
  }

  async getTeams(): Promise<ProviderTeam[]> {
    return readCsvFile(this.dir, "teams.csv").map((r) => ({
      externalId: r.external_id || r.id,
      name: r.name,
      code: r.code || null,
      flagUrl: r.flag_url || null,
      groupCode: r.group_code || null,
    }));
  }

  async getGroups(): Promise<ProviderGroup[]> {
    const rows = readCsvFile(this.dir, "groups.csv");
    const map = new Map<string, ProviderGroup>();

    for (const r of rows) {
      const code = r.group_code;
      if (!map.has(code)) {
        map.set(code, { code, name: r.group_name || `Group ${code}`, teamExternalIds: [] });
      }
      map.get(code)!.teamExternalIds.push(r.team_external_id);
    }

    return Array.from(map.values());
  }

  async getPlayers(): Promise<ProviderPlayer[]> {
    return readCsvFile(this.dir, "players.csv").map((r) => ({
      externalId: r.external_id || r.id,
      teamExternalId: r.team_external_id,
      name: r.name,
      position: r.position || null,
      photoUrl: r.photo_url || null,
    }));
  }

  async getMatches(): Promise<ProviderMatch[]> {
    return readCsvFile(this.dir, "matches.csv").map((r) => ({
      externalId: r.external_id || r.id,
      homeTeamExternalId: r.home_team_external_id,
      awayTeamExternalId: r.away_team_external_id,
      kickoffAt: r.kickoff_at,
      status: (r.status as MatchStatus) || "scheduled",
      homeScore: r.home_score ? parseInt(r.home_score, 10) : null,
      awayScore: r.away_score ? parseInt(r.away_score, 10) : null,
      stage: r.stage || "group",
      groupCode: r.group_code || null,
      round: r.round || null,
    }));
  }

  async getMatchDetails(): Promise<ProviderMatchDetails | null> {
    return null;
  }

  async getStandings(): Promise<ProviderStandings> {
    const rows = readCsvFile(this.dir, "standings.csv");
    const groupMap = new Map<string, ProviderStandings["groups"][0]>();

    for (const r of rows) {
      const code = r.group_code;
      if (!groupMap.has(code)) {
        groupMap.set(code, { code, name: `Group ${code}`, rows: [] });
      }
      groupMap.get(code)!.rows.push({
        groupCode: code,
        teamExternalId: r.team_external_id,
        position: parseInt(r.position, 10),
        played: parseInt(r.played || "0", 10),
        won: parseInt(r.won || "0", 10),
        drawn: parseInt(r.drawn || "0", 10),
        lost: parseInt(r.lost || "0", 10),
        goalsFor: parseInt(r.goals_for || "0", 10),
        goalsAgainst: parseInt(r.goals_against || "0", 10),
        goalDifference: parseInt(r.goal_difference || "0", 10),
        points: parseInt(r.points || "0", 10),
        isQualified: r.is_qualified === "true" || r.is_qualified === "1",
      });
    }

    return { groups: Array.from(groupMap.values()), knockoutQualifiers: [] };
  }
}
