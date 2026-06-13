import axios, { type AxiosInstance } from "axios";
import { getWorldCup2026DateRange } from "@/lib/tournament";

export const FOTMOB_WORLD_CUP_LEAGUE_ID = 77;
const BASE_URL = "https://www.fotmob.com";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/html, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.fotmob.com/",
};

export interface FotMobMatchSummary {
  id: number;
  leagueId?: number;
  home: { id: number; name: string; score?: number };
  away: { id: number; name: string; score?: number };
  status: {
    utcTime?: string;
    started?: boolean;
    finished?: boolean;
    cancelled?: boolean;
    scoreStr?: string;
  };
  pageUrl?: string;
}

export interface FotMobIncident {
  type?: string;
  time?: number;
  timeStr?: string;
  player?: { id?: number; name?: string };
  assist?: { id?: number; name?: string };
  isHome?: boolean;
  card?: string;
}

export interface FotMobLineupPlayer {
  id?: number;
  name?: string;
  positionId?: number;
  position?: string;
  rating?: number;
  minutesPlayed?: number;
  goals?: number;
  assists?: number;
  yellowCards?: number;
  redCards?: number;
}

export interface FotMobSquadMember {
  id: number;
  name: string;
  positionId?: number;
  position?: string;
  shirtNumber?: number;
}

interface FotMobLeagueTeamRow {
  id: number;
  name: string;
}

interface FotMobLeagueApiResponse {
  table?: Array<{ data?: { table?: { all?: FotMobLeagueTeamRow[] } } }>;
  teams?: FotMobLeagueTeamRow[];
}

interface FotMobLeaguePageProps {
  table?: Array<{ data?: { table?: { all?: FotMobLeagueTeamRow[] } } }>;
  allTeams?: FotMobLeagueTeamRow[];
}

interface FotMobTeamResponse {
  squad?: {
    members?: FotMobSquadMember[];
    squad?: FotMobSquadMember[];
  };
  details?: {
    squad?: {
      members?: FotMobSquadMember[];
    };
  };
}

function extractSquadMembers(data: FotMobTeamResponse | null | undefined): FotMobSquadMember[] {
  if (!data) return [];
  const raw =
    data.squad?.members ??
    data.squad?.squad ??
    data.details?.squad?.members ??
    [];
  return raw.filter((m): m is FotMobSquadMember => Boolean(m?.id && m?.name));
}

export interface FotMobMatchDetails {
  general: {
    matchId: string;
    matchTimeUTCDate?: string;
    homeTeam: { id: number; name: string };
    awayTeam: { id: number; name: string };
  };
  header?: {
    status?: {
      finished?: boolean;
      started?: boolean;
      cancelled?: boolean;
      scoreStr?: string;
    };
    teams?: Array<{ name?: string; score?: number }>;
  };
  content?: {
    lineup?: {
      lineups?: Array<{
        teamId: number;
        teamName?: string;
        formation?: string;
        starters?: FotMobLineupPlayer[];
        subs?: FotMobLineupPlayer[];
        players?: FotMobLineupPlayer[];
      }>;
    };
    matchFacts?: {
      events?: FotMobIncident[];
    };
  };
}

function extractNextData(html: string): unknown {
  const marker = "__NEXT_DATA__";
  const idx = html.indexOf(marker);
  if (idx === -1) throw new Error("__NEXT_DATA__ not found in FotMob page");

  const start = html.indexOf(">", idx) + 1;
  const end = html.indexOf("</script>", start);
  if (start <= 0 || end <= start) throw new Error("Malformed __NEXT_DATA__ block");

  const parsed = JSON.parse(html.slice(start, end)) as {
    props?: { pageProps?: unknown };
  };
  if (!parsed.props?.pageProps) throw new Error("FotMob pageProps missing");
  return parsed.props.pageProps;
}

function formatDateYmd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function eachDayInRange(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(start);
  cur.setUTCHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setUTCHours(0, 0, 0, 0);
  while (cur <= endDay) {
    days.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

export class FotMobClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      timeout: 30_000,
      headers: BROWSER_HEADERS,
      validateStatus: (s) => s < 500,
    });
  }

  /** Try JSON API; returns null when FotMob serves HTML fallback. */
  private async tryJson<T>(path: string, params?: Record<string, string | number>): Promise<T | null> {
    try {
      const res = await this.http.get(path, { params });
      const ct = String(res.headers["content-type"] ?? "");
      if (res.status >= 400 || !ct.includes("json")) return null;
      if (typeof res.data === "string" && res.data.trimStart().startsWith("<!")) return null;
      return res.data as T;
    } catch {
      return null;
    }
  }

  private async fetchPageProps(path: string): Promise<unknown> {
    const res = await this.http.get(path, {
      headers: { ...BROWSER_HEADERS, Accept: "text/html,application/xhtml+xml" },
    });
    if (res.status >= 400) {
      throw new Error(`FotMob page ${path} returned HTTP ${res.status}`);
    }
    return extractNextData(String(res.data));
  }

  async getMatchesForDate(date: Date): Promise<FotMobMatchSummary[]> {
    const ymd = formatDateYmd(date);
    const api = await this.tryJson<{ leagues?: Array<{ primaryId?: number; leagueId?: number; matches?: FotMobMatchSummary[] }> }>(
      "/api/matches",
      { date: ymd }
    );

    if (api?.leagues) {
      return api.leagues
        .filter((l) => (l.primaryId ?? l.leagueId) === FOTMOB_WORLD_CUP_LEAGUE_ID)
        .flatMap((l) => l.matches ?? []);
    }

    const pageProps = (await this.fetchPageProps("/leagues/77/overview/world-cup")) as {
      fixtures?: { allMatches?: FotMobMatchSummary[] };
      overview?: { fixtures?: FotMobMatchSummary[] };
    };

    const all = pageProps.fixtures?.allMatches ?? pageProps.overview?.fixtures ?? [];
    return all.filter((m) => {
      if (!m.status?.utcTime) return false;
      const kickoff = new Date(m.status.utcTime);
      return formatDateYmd(kickoff) === ymd;
    });
  }

  async getWorldCupMatchesInRange(start?: Date, end?: Date): Promise<FotMobMatchSummary[]> {
    const range = getWorldCup2026DateRange();
    const from = start ?? range.start;
    const to = end ?? new Date();

    const byId = new Map<number, FotMobMatchSummary>();
    for (const day of eachDayInRange(from, to)) {
      try {
        const dayMatches = await this.getMatchesForDate(day);
        for (const m of dayMatches) byId.set(m.id, m);
      } catch {
        // Individual day failures handled by caller
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    return Array.from(byId.values());
  }

  async getMatchDetails(matchId: number, pageUrl?: string): Promise<FotMobMatchDetails> {
    const api = await this.tryJson<FotMobMatchDetails>("/api/matchDetails", { matchId });
    if (api?.general?.matchId) return api;

    const slug = pageUrl ?? `/match/${matchId}`;
    const path = slug.startsWith("/") ? slug : `/${slug}`;
    const pageProps = (await this.fetchPageProps(path)) as FotMobMatchDetails;
    if (!pageProps?.general?.matchId) {
      throw new Error(`FotMob match ${matchId}: no details in pageProps`);
    }
    return pageProps;
  }

  private async fetchLeagueOverviewHtml(): Promise<string> {
    const res = await this.http.get("/leagues/77/overview/world-cup", {
      headers: { ...BROWSER_HEADERS, Accept: "text/html,application/xhtml+xml" },
    });
    if (res.status >= 400) {
      throw new Error(`FotMob league page returned HTTP ${res.status}`);
    }
    return String(res.data);
  }

  /** Parse /teams/{id}/overview/{slug} links embedded in league HTML. */
  discoverTeamLinksFromHtml(html: string): Array<{ id: number; slug: string }> {
    const re = /\/teams\/(\d+)\/overview\/([a-z0-9-]+)/gi;
    const byId = new Map<number, string>();
    let match: RegExpExecArray | null;
    while ((match = re.exec(html)) !== null) {
      byId.set(parseInt(match[1], 10), match[2]);
    }
    return [...byId.entries()].map(([id, slug]) => ({ id, slug }));
  }

  async discoverWorldCupTeams(): Promise<Array<{ id: number; name: string; slug: string }>> {
    const html = await this.fetchLeagueOverviewHtml();
    const links = this.discoverTeamLinksFromHtml(html);
    if (links.length === 0) {
      throw new Error("No team links found on FotMob World Cup page");
    }
    return links.map(({ id, slug }) => ({
      id,
      slug,
      name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }));
  }

  async getWorldCupTeams(): Promise<Array<{ id: number; name: string; slug?: string }>> {
    const api = await this.tryJson<FotMobLeagueApiResponse>("/api/leagues", {
      id: FOTMOB_WORLD_CUP_LEAGUE_ID,
    });

    const fromTable = api?.table?.flatMap((t) => t.data?.table?.all ?? []) ?? [];
    if (fromTable.length > 0) return fromTable;
    if (api?.teams?.length) return api.teams;

    try {
      const html = await this.fetchLeagueOverviewHtml();
      const pageProps = extractNextData(html) as FotMobLeaguePageProps;
      const fromPage = pageProps.table?.flatMap((t) => t.data?.table?.all ?? []) ?? pageProps.allTeams ?? [];
      if (fromPage.length > 0) return fromPage;
    } catch {
      // fall through
    }

    return this.discoverWorldCupTeams();
  }

  async getTeamSquad(teamId: number, slug?: string): Promise<FotMobSquadMember[]> {
    const squadParams = {
      id: teamId,
      tab: "squad",
      type: "national",
      timeZone: "Africa/Cairo",
    };

    const api = await this.tryJson<FotMobTeamResponse>("/api/teams", squadParams);
    const members = extractSquadMembers(api);
    if (members.length > 0) return members;

    const overviewPath = slug ? `/teams/${teamId}/overview/${slug}` : `/teams/${teamId}/overview`;
    try {
      const html = await this.http.get(overviewPath, {
        headers: { ...BROWSER_HEADERS, Accept: "text/html,application/xhtml+xml" },
      });
      const pageProps = extractNextData(String(html.data)) as FotMobTeamResponse;
      const fromPage = extractSquadMembers(pageProps);
      if (fromPage.length > 0) return fromPage;
    } catch {
      // fall through
    }

    throw new Error(`FotMob team ${teamId}: no squad data`);
  }
}

export const fotmobClient = new FotMobClient();

export function normalizeTeamName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const TEAM_ALIASES: Record<string, string[]> = {
  usa: ["united states", "u s a", "usmnt"],
  kor: ["south korea", "korea republic", "korea rep"],
  cze: ["czech republic", "czechia"],
  rsa: ["south africa"],
  bih: ["bosnia and herzegovina", "bosnia"],
  sui: ["switzerland"],
  qat: ["qatar"],
  cpv: ["cape verde", "cabo verde"],
  ksa: ["saudi arabia"],
  civ: ["ivory coast", "cote d ivoire", "côte d ivoire"],
  cur: ["curacao", "curaçao"],
  cod: ["dr congo", "congo dr", "democratic republic of congo"],
  tur: ["turkey", "turkiye", "türkiye"],
};

export function teamNameMatchesDbCode(fotmobName: string, dbCode: string, dbName: string): boolean {
  const norm = normalizeTeamName(fotmobName);
  const code = dbCode.toLowerCase();
  const nameNorm = normalizeTeamName(dbName);

  if (norm === nameNorm || norm.includes(nameNorm) || nameNorm.includes(norm)) return true;

  const aliases = TEAM_ALIASES[code] ?? [];
  return aliases.some((a) => norm.includes(a) || a.includes(norm));
}

export function mapFotMobStatus(m: FotMobMatchSummary): "scheduled" | "live" | "finished" | "postponed" | "cancelled" {
  if (m.status.cancelled) return "cancelled";
  if (m.status.finished) return "finished";
  if (m.status.started) return "live";
  return "scheduled";
}

export function parseScoreStr(scoreStr?: string): { home: number | null; away: number | null } {
  if (!scoreStr) return { home: null, away: null };
  const parts = scoreStr.split(/[-–]/).map((s) => parseInt(s.trim(), 10));
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return { home: null, away: null };
  return { home: parts[0], away: parts[1] };
}

export function mapFotMobPosition(positionId?: number, position?: string): string | null {
  if (position) {
    const p = position.toLowerCase();
    if (p.includes("goal")) return "Goalkeeper";
    if (p.includes("def")) return "Defender";
    if (p.includes("mid")) return "Midfielder";
    if (p.includes("for") || p.includes("att")) return "Forward";
  }
  switch (positionId) {
    case 11:
      return "Goalkeeper";
    case 32:
    case 34:
    case 36:
    case 38:
      return "Defender";
    case 64:
    case 66:
    case 68:
    case 70:
      return "Midfielder";
    case 97:
    case 99:
      return "Forward";
    default:
      return null;
  }
}

export function extractIncidents(details: FotMobMatchDetails): FotMobIncident[] {
  const events = details.content?.matchFacts?.events;
  if (Array.isArray(events) && events.length > 0) return events;

  const headerEvents = (details.header as { events?: FotMobIncident[] } | undefined)?.events;
  return headerEvents ?? [];
}
