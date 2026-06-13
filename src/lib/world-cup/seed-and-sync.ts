import { db } from "@/db";

import { matches } from "@/db/schema";

import { eq, and, gte, lte } from "drizzle-orm";

import { getDataProvider } from "@/lib/data-provider";

import { externalIdKey } from "@/lib/data-provider/types";

import { scoreMatch } from "@/lib/scoring";

import { getWorldCup2026DateRange } from "@/lib/tournament";

import {

  ensureTournamentStages,

  ingestTeams,

  ingestGroups,

  ingestGroupsFromTeams,

  ingestPlayers,

  ingestMatches,

  ingestMatchDetails,

  ingestStandings,

  buildTeamMapFromDb,

  buildGroupMapFromDb,

} from "./ingest";

import {

  syncKnockoutProgression,

  syncGroupQualifiersFromStandings,

  isGroupStageComplete,

  scoreKnockoutQualifiersFromDb,

} from "./standings-sync";

import {

  startSyncLog,

  completeSyncLog,

  appendSyncError,

  logInfo,

} from "./sync-logger";

import type { DataProvider, ProviderMatch } from "@/lib/data-provider/types";

import { JsonDataProvider } from "@/lib/data-provider/json-provider";



export interface SeedResult {

  teams: number;

  groups: number;

  matches: number;

  players: number;

  standings: number;

}



export async function seedWorldCupFromProvider(provider?: DataProvider): Promise<SeedResult> {

  const p = provider ?? getDataProvider();

  const logId = await startSyncLog("full_seed");



  try {

    logInfo(`Seeding World Cup data via ${p.name} provider...`);



    const stages = await ensureTournamentStages();



    let teamMap = await ingestTeams((await p.getTeams?.()) ?? []);

    if (teamMap.size === 0) {

      throw new Error("No teams returned from provider");

    }



    let groupMap: Map<string, string>;

    if (p.getGroups) {

      groupMap = await ingestGroups(await p.getGroups(), teamMap);

    } else {

      groupMap = await ingestGroupsFromTeams(

        (await p.getTeams?.()) ?? [],

        teamMap

      );

    }



    const matchList = await p.getMatches();

    const matchCount = await ingestMatches(matchList, stages, teamMap, groupMap);



    let playerCount = 0;

    if (p.getPlayers) {

      playerCount = await ingestPlayers(await p.getPlayers(), teamMap);

    }



    const standings = await p.getStandings();

    const standingsCount = await ingestStandings(standings, teamMap);

    await syncGroupQualifiersFromStandings(standings, teamMap);



    const result: SeedResult = {

      teams: teamMap.size,

      groups: groupMap.size,

      matches: matchCount,

      players: playerCount,

      standings: standingsCount,

    };



    await completeSyncLog(logId, "success", `World Cup seed completed via ${p.name}`, result);

    return result;

  } catch (error) {

    await completeSyncLog(

      logId,

      "failed",

      error instanceof Error ? error.message : "Seed failed"

    );

    throw error;

  }

}



export interface DailySyncResult {

  matchesChecked: number;

  matchesUpdated: number;

  playerStatsUpdated: number;

  matchesScored: number;

  standingsUpdated: number;

  knockoutStagesScored: number;

  errors: string[];

}



export async function runDailyResultsSync(provider?: DataProvider): Promise<DailySyncResult> {

  const p = provider ?? getDataProvider();

  const logId = await startSyncLog("daily_results");



  const result: DailySyncResult = {

    matchesChecked: 0,

    matchesUpdated: 0,

    playerStatsUpdated: 0,

    matchesScored: 0,

    standingsUpdated: 0,

    knockoutStagesScored: 0,

    errors: [],

  };



  try {

    logInfo(`Starting daily results sync via ${p.name} provider...`);



    let teamMap = await buildTeamMapFromDb();

    if (teamMap.size === 0) {

      logInfo("No teams in database — seeding from JSON first...");

      const jsonPath = process.env.WORLD_CUP_JSON_PATH;

      await seedWorldCupFromProvider(new JsonDataProvider(jsonPath));

      teamMap = await buildTeamMapFromDb();

    }



    let standings;

    try {

      standings = await p.getStandings();

      result.standingsUpdated = await ingestStandings(standings, teamMap);

    } catch (err) {

      const msg = err instanceof Error ? err.message : String(err);

      result.errors.push(`Standings sync: ${msg}`);

      await appendSyncError(logId, `Standings sync failed: ${msg}`, { provider: p.name });

    }



    if (standings && (await isGroupStageComplete())) {

      await syncGroupQualifiersFromStandings(standings, teamMap);

    }



    let providerMatches: ProviderMatch[] = [];
    try {
      providerMatches = await p.getMatches();

    } catch (err) {

      const msg = err instanceof Error ? err.message : String(err);

      result.errors.push(`Fetch matches: ${msg}`);

      await appendSyncError(logId, `FotMob/API match fetch failed: ${msg}`, { provider: p.name });

      providerMatches = [];

    }



    const range = getWorldCup2026DateRange();

    const syncable = providerMatches.filter(
      (m) => m.status === "finished" || m.status === "live"
    );



    const dbMatches = await db.query.matches.findMany({

      where: and(

        gte(matches.kickoffAt, range.start),

        lte(matches.kickoffAt, range.end)

      ),

      with: { homeTeam: true, awayTeam: true },

    });



    for (const pm of syncable) {

      const homeId = teamMap.get(externalIdKey(pm.homeTeamExternalId));

      const awayId = teamMap.get(externalIdKey(pm.awayTeamExternalId));

      if (!homeId || !awayId) continue;



      const dbMatch =

        dbMatches.find(

          (m) => m.apiExternalId != null && String(m.apiExternalId) === externalIdKey(pm.externalId)

        ) ??

        dbMatches.find(

          (m) =>

            m.homeTeamId === homeId &&

            m.awayTeamId === awayId &&

            Math.abs(new Date(pm.kickoffAt).getTime() - m.kickoffAt.getTime()) < 86_400_000

        );



      if (!dbMatch) continue;



      result.matchesChecked++;



      try {

        const details = await p.getMatchDetails(pm.externalId);

        if (!details) continue;



        const wasScored = dbMatch.isScored;



        const { playerStats } = await ingestMatchDetails(dbMatch.id, details, teamMap);

        result.matchesUpdated++;

        result.playerStatsUpdated += playerStats;



        if (details.match.status === "finished" && !wasScored) {

          logInfo(`Triggering scoreMatch() for ${dbMatch.homeTeam.name} vs ${dbMatch.awayTeam.name}`);

          await scoreMatch(dbMatch.id);

          result.matchesScored++;

        }

      } catch (err) {

        const msg = err instanceof Error ? err.message : String(err);

        const label = `${dbMatch.homeTeam.name} vs ${dbMatch.awayTeam.name}`;

        result.errors.push(`Match ${label}: ${msg}`);

        await appendSyncError(logId, `Match update failed (${label}): ${msg}`, {

          matchId: dbMatch.id,

          provider: p.name,

        });

      }

    }



    const knockout = await syncKnockoutProgression();

    logInfo(`Knockout progression: ${knockout.qualified} qualified, ${knockout.eliminated} eliminated`);



    result.knockoutStagesScored = await scoreKnockoutQualifiersFromDb();

    if (result.knockoutStagesScored > 0) {

      logInfo(`Triggered scoreTournamentStage() for ${result.knockoutStagesScored} knockout round(s)`);

    }



    const status = result.errors.length > 0 ? "partial" : "success";

    await completeSyncLog(logId, status, "Daily results sync completed", {

      ...result,

      knockout,

      provider: p.name,

    });



    return result;

  } catch (error) {

    const msg = error instanceof Error ? error.message : "Daily sync failed";

    await appendSyncError(logId, msg);

    await completeSyncLog(logId, "failed", msg, result);

    throw error;

  }

}



export async function seedFromJsonFile(filePath?: string): Promise<SeedResult> {

  const provider = new JsonDataProvider(filePath);

  return seedWorldCupFromProvider(provider);

}



export async function seedFromCsvDir(dir?: string) {

  const { CsvDataProvider } = await import("@/lib/data-provider/csv-provider");

  return seedWorldCupFromProvider(new CsvDataProvider(dir));

}


