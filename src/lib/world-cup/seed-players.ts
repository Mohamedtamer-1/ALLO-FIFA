import fs from "fs";
import path from "path";
import { db } from "@/db";
import { teams, players } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  fotmobClient,
  teamNameMatchesDbCode,
  mapFotMobPosition,
  normalizeTeamName,
} from "@/lib/fotmob/client";
import { ApiFootballProvider } from "@/lib/data-provider/api-football-provider";
import { isApiConfigured } from "@/lib/api-football";
import { ingestPlayers, buildTeamMapFromDb } from "./ingest";
import type { ProviderPlayer } from "@/lib/data-provider/types";
import { startSyncLog, completeSyncLog, appendSyncError, logInfo } from "./sync-logger";

export interface SeedPlayersResult {
  source: "fotmob" | "api-football";
  teamsProcessed: number;
  teamsMatched: number;
  playersInserted: number;
  errors: string[];
}

const TEAM_ID_MAP_PATH = path.join(process.cwd(), "data", "world-cup", "fotmob-team-ids.json");

function loadManualTeamIdMap(): Record<string, number> {
  if (!fs.existsSync(TEAM_ID_MAP_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(TEAM_ID_MAP_PATH, "utf-8")) as Record<string, number>;
  } catch {
    return {};
  }
}

function findFotMobTeamId(
  dbTeam: { code: string | null; name: string },
  fotmobTeams: Array<{ id: number; name: string; slug?: string }>,
  manualMap: Record<string, number>
): { id: number; slug?: string } | null {
  const code = (dbTeam.code ?? dbTeam.name.slice(0, 3)).toLowerCase();
  if (manualMap[code]) return { id: manualMap[code] };

  const byName = fotmobTeams.find((ft) => teamNameMatchesDbCode(ft.name, code, dbTeam.name));
  if (byName) return { id: byName.id, slug: byName.slug };

  const codeNorm = normalizeTeamName(code);
  const bySlug = fotmobTeams.find((ft) => ft.slug && normalizeTeamName(ft.slug).includes(codeNorm));
  if (bySlug) return { id: bySlug.id, slug: bySlug.slug };

  return null;
}

async function importPlayers(allPlayers: ProviderPlayer[], dbTeams: Awaited<ReturnType<typeof db.query.teams.findMany>>) {
  const teamMap = await buildTeamMapFromDb();
  for (const t of dbTeams) {
    if (t.code) teamMap.set(t.code.toLowerCase(), t.id);
    teamMap.set(t.id, t.id);
  }
  return ingestPlayers(allPlayers, teamMap);
}

export async function seedPlayersFromFotMob(): Promise<SeedPlayersResult> {
  const logId = await startSyncLog("full_seed");
  const result: SeedPlayersResult = {
    source: "fotmob",
    teamsProcessed: 0,
    teamsMatched: 0,
    playersInserted: 0,
    errors: [],
  };

  try {
    logInfo("Fetching World Cup squads from FotMob...");

    const dbTeams = await db.query.teams.findMany({ orderBy: (t, { asc }) => [asc(t.name)] });
    if (dbTeams.length === 0) {
      throw new Error("No teams in database — run db:reset:wc or db:import:json first");
    }

    const manualMap = loadManualTeamIdMap();
    const fotmobTeams = await fotmobClient.getWorldCupTeams();
    logInfo(`FotMob returned ${fotmobTeams.length} World Cup teams`);

    const allPlayers: ProviderPlayer[] = [];

    for (const dbTeam of dbTeams) {
      result.teamsProcessed++;
      const match = findFotMobTeamId(dbTeam, fotmobTeams, manualMap);

      if (!match) {
        const msg = `No FotMob match for ${dbTeam.name} (${dbTeam.code})`;
        result.errors.push(msg);
        await appendSyncError(logId, msg, { teamId: dbTeam.id });
        continue;
      }

      try {
        const squad = await fotmobClient.getTeamSquad(match.id, match.slug);
        result.teamsMatched++;

        await db.delete(players).where(eq(players.teamId, dbTeam.id));
        await db.update(teams).set({ apiExternalId: match.id }).where(eq(teams.id, dbTeam.id));

        for (const member of squad) {
          allPlayers.push({
            externalId: member.id,
            teamExternalId: dbTeam.code?.toLowerCase() ?? dbTeam.id,
            name: member.name,
            position: mapFotMobPosition(member.positionId, member.position),
          });
        }

        logInfo(`  ${dbTeam.name}: ${squad.length} players`);
        await new Promise((r) => setTimeout(r, 300));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const label = `${dbTeam.name}: ${msg}`;
        result.errors.push(label);
        await appendSyncError(logId, label, { teamId: dbTeam.id, fotmobId: match.id });
      }
    }

    if (result.teamsMatched === 0) {
      throw new Error("FotMob returned no squads — try API-Football fallback or add data/world-cup/fotmob-team-ids.json");
    }

    result.playersInserted = await importPlayers(allPlayers, dbTeams);

    const status = result.errors.length > 0 ? "partial" : "success";
    await completeSyncLog(logId, status, "FotMob squad import completed", result);
    return result;
  } catch (error) {
    await completeSyncLog(
      logId,
      "failed",
      error instanceof Error ? error.message : "FotMob squad import failed",
      result
    );
    throw error;
  }
}

export async function seedPlayersFromApiFootball(): Promise<SeedPlayersResult> {
  if (!isApiConfigured()) {
    throw new Error("API_FOOTBALL_KEY not configured");
  }

  const logId = await startSyncLog("full_seed");
  const result: SeedPlayersResult = {
    source: "api-football",
    teamsProcessed: 0,
    teamsMatched: 0,
    playersInserted: 0,
    errors: [],
  };

  try {
    logInfo("Fetching World Cup squads from API-Football...");
    const provider = new ApiFootballProvider();
    const squad = await provider.getPlayers();
    if (squad.length === 0) {
      throw new Error("API-Football returned no players (2026 may require paid plan — try WORLD_CUP_SEASON=2022)");
    }

    const dbTeams = await db.query.teams.findMany();
    result.teamsProcessed = dbTeams.length;

    for (const t of dbTeams) {
      await db.delete(players).where(eq(players.teamId, t.id));
    }

    result.playersInserted = await importPlayers(squad, dbTeams);
    result.teamsMatched = dbTeams.length;

    await completeSyncLog(logId, "success", "API-Football squad import completed", result);
    return result;
  } catch (error) {
    await completeSyncLog(
      logId,
      "failed",
      error instanceof Error ? error.message : "API-Football squad import failed",
      result
    );
    throw error;
  }
}

/** Try FotMob first, then API-Football if configured. */
export async function seedFullSquads(): Promise<SeedPlayersResult> {
  try {
    return await seedPlayersFromFotMob();
  } catch (fotmobError) {
    logInfo(`FotMob import failed: ${fotmobError instanceof Error ? fotmobError.message : fotmobError}`);
    if (isApiConfigured()) {
      logInfo("Falling back to API-Football...");
      return seedPlayersFromApiFootball();
    }
    throw fotmobError;
  }
}
