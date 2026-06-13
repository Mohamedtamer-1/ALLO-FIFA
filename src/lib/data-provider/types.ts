export type ExternalId = string | number;

export type MatchStatus =
  | "scheduled"
  | "live"
  | "halftime"
  | "finished"
  | "postponed"
  | "cancelled";

export interface ProviderTeam {
  externalId: ExternalId;
  name: string;
  code?: string | null;
  flagUrl?: string | null;
  groupCode?: string | null;
}

export interface ProviderGroup {
  code: string;
  name: string;
  teamExternalIds: ExternalId[];
}

export interface ProviderPlayer {
  externalId: ExternalId;
  teamExternalId: ExternalId;
  name: string;
  position?: string | null;
  jerseyNumber?: number | null;
  photoUrl?: string | null;
}

export interface ProviderMatch {
  externalId: ExternalId;
  homeTeamExternalId: ExternalId;
  awayTeamExternalId: ExternalId;
  kickoffAt: string;
  status: MatchStatus;
  homeScore?: number | null;
  awayScore?: number | null;
  stage: string;
  groupCode?: string | null;
  round?: string | null;
}

export interface ProviderMatchEvent {
  externalId?: ExternalId | null;
  type: "goal" | "own_goal" | "penalty_goal" | "missed_penalty" | "yellow_card" | "red_card" | "substitution";
  minute?: number | null;
  playerExternalId?: ExternalId | null;
  assistPlayerExternalId?: ExternalId | null;
  teamExternalId?: ExternalId | null;
  detail?: Record<string, unknown>;
}

export interface ProviderPlayerMatchStat {
  playerExternalId: ExternalId;
  teamExternalId: ExternalId;
  isStarting: boolean;
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheet: boolean;
  position?: string | null;
}

export interface ProviderMatchDetails {
  match: ProviderMatch;
  events: ProviderMatchEvent[];
  playerStats: ProviderPlayerMatchStat[];
}

export interface ProviderStandingRow {
  groupCode: string;
  teamExternalId: ExternalId;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  isQualified: boolean;
}

export interface ProviderStandings {
  groups: Array<{
    code: string;
    name: string;
    rows: ProviderStandingRow[];
  }>;
  knockoutQualifiers: Array<{
    stage: string;
    teamExternalIds: ExternalId[];
  }>;
}

export interface ProviderWorldCupBundle {
  season: number;
  teams: ProviderTeam[];
  groups: ProviderGroup[];
  players: ProviderPlayer[];
  matches: ProviderMatch[];
  standings?: ProviderStandings;
  matchDetails?: Record<string, ProviderMatchDetails>;
}

export interface DataProvider {
  readonly name: string;
  getMatches(season?: number): Promise<ProviderMatch[]>;
  getMatchDetails(matchExternalId: ExternalId): Promise<ProviderMatchDetails | null>;
  getStandings(season?: number): Promise<ProviderStandings>;
  getTeams?(season?: number): Promise<ProviderTeam[]>;
  getPlayers?(season?: number): Promise<ProviderPlayer[]>;
  getGroups?(season?: number): Promise<ProviderGroup[]>;
}

export function externalIdKey(id: ExternalId): string {
  return String(id);
}
