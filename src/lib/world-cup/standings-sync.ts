import { db } from "@/db";
import { matches, teams, stageQualifiers, tournamentStages } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { scoreTournamentStage } from "@/lib/scoring";
import type { ProviderStandings } from "@/lib/data-provider/types";
import { externalIdKey } from "@/lib/data-provider/types";
import type { IdMap } from "./ingest";

const KNOCKOUT_STAGE_ORDER = [
  "round_of_32",
  "round_of_16",
  "quarter_final",
  "semi_final",
  "final",
] as const;

const STAGE_TO_SCORE_TYPE: Record<string, string> = {
  round_of_32: "round_of_32",
  round_of_16: "round_of_16",
  quarter_final: "quarter_final",
  semi_final: "semi_final",
  final: "final",
};

const NEXT_STAGE: Record<string, string> = {
  round_of_32: "round_of_16",
  round_of_16: "quarter_final",
  quarter_final: "semi_final",
  semi_final: "final",
};

export async function syncKnockoutProgression(): Promise<{ eliminated: number; qualified: number }> {
  const stages = await db.query.tournamentStages.findMany();
  const stageByKey = Object.fromEntries(stages.map((s) => [s.stage, s]));

  const finishedKnockout = await db.query.matches.findMany({
    where: and(eq(matches.status, "finished")),
    with: { stage: true, homeTeam: true, awayTeam: true },
  });

  let eliminated = 0;
  let qualified = 0;

  for (const match of finishedKnockout) {
    const stageKey = match.stage?.stage;
    if (!stageKey || stageKey === "group") continue;
    if (match.homeScore === null || match.awayScore === null) continue;

    const winnerId =
      match.homeScore > match.awayScore
        ? match.homeTeamId
        : match.awayScore > match.homeScore
          ? match.awayTeamId
          : null;

    const loserId =
      winnerId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;

    if (loserId) {
      await db.update(teams).set({ isEliminated: true }).where(eq(teams.id, loserId));
      eliminated++;
    }

    if (!winnerId) continue;

    const stageId = stageByKey[stageKey]?.id;
    if (!stageId) continue;

    await db
      .insert(stageQualifiers)
      .values({ stageId, teamId: winnerId, resolvedAt: new Date() })
      .onConflictDoNothing();

    qualified++;

    const nextStageKey = NEXT_STAGE[stageKey];
    if (nextStageKey && stageByKey[nextStageKey]) {
      await db
        .insert(stageQualifiers)
        .values({
          stageId: stageByKey[nextStageKey].id,
          teamId: winnerId,
          resolvedAt: new Date(),
        })
        .onConflictDoNothing();
    }
  }

  return { eliminated, qualified };
}

/** Award tournament-stage fantasy points for knockout qualifiers recorded in DB. */
export async function scoreKnockoutQualifiersFromDb(): Promise<number> {
  const stages = await db.query.tournamentStages.findMany();
  let scored = 0;

  for (const stageKey of KNOCKOUT_STAGE_ORDER) {
    const stage = stages.find((s) => s.stage === stageKey);
    if (!stage) continue;

    const stageMatches = await db.query.matches.findMany({
      where: eq(matches.stageId, stage.id),
    });

    if (stageMatches.length > 0 && !stageMatches.every((m) => m.status === "finished")) {
      continue;
    }

    const qualifiers = await db.query.stageQualifiers.findMany({
      where: eq(stageQualifiers.stageId, stage.id),
    });

    const teamIds = qualifiers.map((q) => q.teamId);
    if (teamIds.length === 0) continue;

    const scoreType = STAGE_TO_SCORE_TYPE[stageKey];
    if (scoreType) {
      await scoreTournamentStage(scoreType, teamIds);
      scored++;
    }
  }

  return scored;
}

export async function syncGroupQualifiersFromStandings(
  standings: ProviderStandings,
  teamMap: IdMap
): Promise<string[]> {
  const groupStage = await db.query.tournamentStages.findFirst({
    where: eq(tournamentStages.stage, "group"),
  });
  if (!groupStage) return [];

  const qualifiedTeamIds: string[] = [];

  for (const group of standings.groups) {
    const topTeams = group.rows.filter((r) => r.isQualified).map((r) => teamMap.get(externalIdKey(r.teamExternalId))).filter(Boolean) as string[];

    for (const teamId of topTeams) {
      await db
        .insert(stageQualifiers)
        .values({ stageId: groupStage.id, teamId, groupId: null, resolvedAt: new Date() })
        .onConflictDoNothing();
      qualifiedTeamIds.push(teamId);
    }

    const eliminated = group.rows.filter((r) => !r.isQualified && r.played >= 3);
    for (const row of eliminated) {
      const teamId = teamMap.get(externalIdKey(row.teamExternalId));
      if (teamId) {
        await db.update(teams).set({ isEliminated: true }).where(eq(teams.id, teamId));
      }
    }
  }

  if (qualifiedTeamIds.length > 0) {
    await scoreTournamentStage("group", qualifiedTeamIds);
  }

  for (const kq of standings.knockoutQualifiers) {
    const teamIds = kq.teamExternalIds
      .map((id) => teamMap.get(externalIdKey(id)))
      .filter(Boolean) as string[];

    const stage = await db.query.tournamentStages.findFirst({
      where: eq(tournamentStages.stage, kq.stage as typeof tournamentStages.$inferSelect.stage),
    });

    if (stage && teamIds.length > 0) {
      for (const teamId of teamIds) {
        await db
          .insert(stageQualifiers)
          .values({ stageId: stage.id, teamId, resolvedAt: new Date() })
          .onConflictDoNothing();
      }
      await scoreTournamentStage(kq.stage, teamIds);
    }
  }

  return qualifiedTeamIds;
}

export async function isGroupStageComplete(): Promise<boolean> {
  const groupStage = await db.query.tournamentStages.findFirst({
    where: eq(tournamentStages.stage, "group"),
  });
  if (!groupStage) return false;

  const groupMatches = await db.query.matches.findMany({
    where: eq(matches.stageId, groupStage.id),
  });

  if (groupMatches.length === 0) return false;
  return groupMatches.every((m) => m.status === "finished");
}
