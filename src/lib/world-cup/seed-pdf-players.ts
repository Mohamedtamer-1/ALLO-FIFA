import fs from "fs";
import path from "path";
import { db } from "@/db";
import { players, teams } from "@/db/schema";
import { eq } from "drizzle-orm";
import { normalizePosition } from "@/lib/world-cup/ingest";
import { parseSquadsFromPdf, type ParsedSquad } from "@/lib/world-cup/pdf-squad-parser";
import type { ProviderPlayer } from "@/lib/data-provider/types";
import { OFFICIAL_GROUPS } from "@/data/world-cup-2026-official";

export interface SeedPdfPlayersResult {
  squadsParsed: number;
  teamsMatched: number;
  teamsMissing: string[];
  playersInserted: number;
  jsonUpdated: boolean;
  jsonPath?: string;
}

const DEFAULT_PDF = path.join(process.cwd(), "SquadLists-English.pdf");
const DEFAULT_JSON = path.join(process.cwd(), "data", "world-cup", "world-cup.json");

function buildTeamExternalIdByFifaCode(): Map<string, string> {
  const map = new Map<string, string>();
  for (const members of Object.values(OFFICIAL_GROUPS)) {
    for (const team of members) {
      map.set(team.code.toUpperCase(), team.id);
    }
  }
  return map;
}

function squadsToProviderPlayers(
  squads: ParsedSquad[],
  teamExternalIdByCode: Map<string, string>
): ProviderPlayer[] {
  const out: ProviderPlayer[] = [];

  for (const squad of squads) {
    const teamExternalId =
      teamExternalIdByCode.get(squad.fifaCode.toLowerCase()) ?? squad.fifaCode.toLowerCase();

    for (const p of squad.players) {
      out.push({
        externalId: `${teamExternalId}-p${p.jerseyNumber}`,
        teamExternalId,
        name: p.name,
        position: normalizePosition(p.position),
        jerseyNumber: p.jerseyNumber,
      });
    }
  }

  return out;
}

function updateWorldCupJson(jsonPath: string, providerPlayers: ProviderPlayer[]): void {
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as Record<string, unknown>;
  raw.players = providerPlayers.map((p) => ({
    externalId: p.externalId,
    teamExternalId: p.teamExternalId,
    name: p.name,
    position: p.position ?? null,
    jerseyNumber: p.jerseyNumber ?? null,
    photoUrl: p.photoUrl ?? null,
  }));
  fs.writeFileSync(jsonPath, `${JSON.stringify(raw, null, 2)}\n`, "utf-8");
}

export async function seedPlayersFromPdf(
  pdfPath: string = DEFAULT_PDF,
  options: { updateJson?: boolean; jsonPath?: string } = {}
): Promise<SeedPdfPlayersResult> {
  if (!fs.existsSync(pdfPath)) {
    throw new Error(`PDF not found: ${pdfPath}`);
  }

  const squads = await parseSquadsFromPdf(pdfPath);
  const dbTeams = await db.query.teams.findMany();
  const teamByCode = new Map(
    dbTeams.filter((t) => t.code).map((t) => [t.code!.toUpperCase(), t])
  );
  const teamExternalIdByCode = buildTeamExternalIdByFifaCode();

  const teamsMissing: string[] = [];
  let teamsMatched = 0;
  let playersInserted = 0;

  for (const squad of squads) {
    const team = teamByCode.get(squad.fifaCode);
    if (!team) {
      teamsMissing.push(`${squad.teamName} (${squad.fifaCode})`);
      continue;
    }

    teamsMatched++;
    await db.delete(players).where(eq(players.teamId, team.id));

    if (squad.players.length > 0) {
      await db.insert(players).values(
        squad.players.map((p) => ({
          teamId: team.id,
          name: p.name,
          position: normalizePosition(p.position),
          jerseyNumber: p.jerseyNumber,
          isActive: true,
        }))
      );
      playersInserted += squad.players.length;
    }
  }

  let jsonUpdated = false;
  const jsonPath = options.jsonPath ?? process.env.WORLD_CUP_JSON_PATH ?? DEFAULT_JSON;

  if (options.updateJson && fs.existsSync(jsonPath)) {
    const providerPlayers = squadsToProviderPlayers(squads, teamExternalIdByCode);
    updateWorldCupJson(jsonPath, providerPlayers);
    jsonUpdated = true;
  }

  return {
    squadsParsed: squads.length,
    teamsMatched,
    teamsMissing,
    playersInserted,
    jsonUpdated,
    jsonPath: jsonUpdated ? jsonPath : undefined,
  };
}
