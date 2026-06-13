const BASE_URL =
  process.env.API_FOOTBALL_BASE_URL ?? "https://v3.football.api-sports.io";

interface ApiFootballResponse<T> {
  response: T[];
  results: number;
  errors?: Record<string, string> | string[];
  message?: string;
}

export class ApiFootballError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiFootballError";
  }
}

export function getWorldCupSeason(): number {
  return parseInt(process.env.WORLD_CUP_SEASON ?? "2026", 10);
}

export interface ApiFixture {
  fixture: {
    id: number;
    date: string;
    status: { short: string; long: string };
  };
  league: { id: number; season: number; round?: string };
  teams: {
    home: { id: number; name: string; logo: string };
    away: { id: number; name: string; logo: string };
  };
  goals: { home: number | null; away: number | null };
  score: {
    fulltime: { home: number | null; away: number | null };
  };
}

export interface ApiTeam {
  team: {
    id: number;
    name: string;
    code: string | null;
    logo: string;
  };
}

export interface ApiSquad {
  team: { id: number; name: string };
  players: Array<{
    id: number;
    name: string;
    position: string | null;
    photo: string | null;
  }>;
}

export interface ApiStandingsGroup {
  group: string;
  table: Array<{
    rank: number;
    team: { id: number; name: string; logo: string };
    points: number;
    goalsDiff: number;
    all: { played: number; win: number; draw: number; lose: number; goals: { for: number; against: number } };
  }>;
}

interface ApiStandingsResponse {
  league: unknown;
  standings: ApiStandingsGroup[][];
}

export interface ApiEvent {
  time: { elapsed: number };
  team: { id: number };
  player: { id: number; name: string };
  assist: { id: number | null; name: string | null };
  type: string;
  detail: string;
}

async function apiFetch<T>(endpoint: string): Promise<T[]> {
  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) return [];

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      "x-apisports-key": apiKey,
    },
    cache: "no-store",
  });

  const data: ApiFootballResponse<T> = await res.json();

  if (data.errors && Object.keys(data.errors).length > 0) {
    const msg =
      typeof data.errors === "object" && !Array.isArray(data.errors)
        ? Object.values(data.errors).join(" ")
        : String(data.errors);
    throw new ApiFootballError(msg);
  }

  if (!res.ok) {
    throw new ApiFootballError(`HTTP ${res.status} for ${endpoint}`);
  }

  return data.response ?? [];
}

export function mapApiStatus(short: string): "scheduled" | "live" | "halftime" | "finished" | "postponed" | "cancelled" {
  const map: Record<string, ReturnType<typeof mapApiStatus>> = {
    TBD: "scheduled",
    NS: "scheduled",
    "1H": "live",
    HT: "halftime",
    "2H": "live",
    ET: "live",
    P: "live",
    FT: "finished",
    AET: "finished",
    PEN: "finished",
    PST: "postponed",
    CANC: "cancelled",
    ABD: "cancelled",
  };
  return map[short] ?? "scheduled";
}

export async function fetchWorldCupTeams(season?: number): Promise<ApiTeam[]> {
  return apiFetch<ApiTeam>(`/teams?league=1&season=${season ?? getWorldCupSeason()}`);
}

export async function fetchWorldCupFixtures(season?: number): Promise<ApiFixture[]> {
  return apiFetch<ApiFixture>(`/fixtures?league=1&season=${season ?? getWorldCupSeason()}`);
}

export async function fetchTeamSquad(teamId: number): Promise<ApiSquad[]> {
  return apiFetch<ApiSquad>(`/players/squads?team=${teamId}`);
}

export async function fetchStandings(season?: number): Promise<ApiStandingsGroup[]> {
  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) return [];

  const year = season ?? getWorldCupSeason();
  const res = await fetch(`${BASE_URL}/standings?league=1&season=${year}`, {
    headers: { "x-apisports-key": apiKey },
    cache: "no-store",
  });

  const data: ApiFootballResponse<ApiStandingsResponse> = await res.json();

  if (data.errors && Object.keys(data.errors).length > 0) {
    const msg =
      typeof data.errors === "object" && !Array.isArray(data.errors)
        ? Object.values(data.errors).join(" ")
        : String(data.errors);
    throw new ApiFootballError(msg);
  }

  if (!res.ok) throw new ApiFootballError(`HTTP ${res.status} for standings`);

  const standings = data.response?.[0]?.standings;
  if (!standings) return [];

  return standings.flat();
}

export async function fetchLiveFixtures(): Promise<ApiFixture[]> {
  return apiFetch<ApiFixture>("/fixtures?live=all");
}

export async function fetchFixtureEvents(fixtureId: number): Promise<ApiEvent[]> {
  return apiFetch<ApiEvent>(`/fixtures/events?fixture=${fixtureId}`);
}

export interface ApiLineupPlayer {
  player: { id: number; name: string; number: number; pos: string | null; grid: string | null };
}

export interface ApiLineup {
  team: { id: number; name: string };
  startXI: ApiLineupPlayer[];
  substitutes: ApiLineupPlayer[];
}

export interface ApiFixturePlayerStat {
  team: { id: number; name: string };
  players: Array<{
    player: { id: number; name: string; photo: string | null };
    statistics: Array<{
      games: { minutes: number | null; position: string | null; substitute: boolean };
      goals: { total: number | null; assists: number | null };
      cards: { yellow: number | null; red: number | null };
    }>;
  }>;
}

export async function fetchFixtureLineups(fixtureId: number): Promise<ApiLineup[]> {
  return apiFetch<ApiLineup>(`/fixtures/lineups?fixture=${fixtureId}`);
}

export async function fetchFixturePlayerStats(fixtureId: number): Promise<ApiFixturePlayerStat[]> {
  return apiFetch<ApiFixturePlayerStat>(`/fixtures/players?fixture=${fixtureId}`);
}

export function mapRoundToStage(round?: string): string {
  if (!round) return "group";
  const r = round.toLowerCase();
  if (r.includes("group")) return "group";
  if (r.includes("round of 32") || r.includes("1/16")) return "round_of_32";
  if (r.includes("round of 16") || r.includes("1/8")) return "round_of_16";
  if (r.includes("quarter")) return "quarter_final";
  if (r.includes("semi")) return "semi_final";
  if (r.includes("3rd") || r.includes("third")) return "third_place";
  if (r === "final" || r.includes("final")) return "final";
  return "group";
}

export function extractGroupCode(round?: string): string | null {
  if (!round) return null;
  const match = round.match(/Group\s+([A-L])/i);
  return match ? match[1].toUpperCase() : null;
}

export function isApiConfigured(): boolean {
  return !!process.env.API_FOOTBALL_KEY;
}
