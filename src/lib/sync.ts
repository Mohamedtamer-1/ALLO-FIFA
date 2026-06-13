import { db } from "@/db";
import { matches, matchEvents, teams, players } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  fetchLiveFixtures,
  fetchFixtureEvents,
  mapApiStatus,
  isApiConfigured,
} from "@/lib/api-football";
import { inngest } from "@/inngest/client";

export async function syncLiveMatches() {
  if (!isApiConfigured()) {
    return { synced: 0, message: "API not configured, using seed data" };
  }

  const liveFixtures = await fetchLiveFixtures();
  let synced = 0;
  let finished: string[] = [];

  for (const fixture of liveFixtures) {
    const dbMatch = await db.query.matches.findFirst({
      where: eq(matches.apiExternalId, fixture.fixture.id),
    });

    if (!dbMatch) continue;

    const newStatus = mapApiStatus(fixture.fixture.status.short);
    const previousStatus = dbMatch.status;

    await db
      .update(matches)
      .set({
        status: newStatus,
        homeScore: fixture.goals.home,
        awayScore: fixture.goals.away,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(matches.id, dbMatch.id));

    synced++;

    if (previousStatus !== "finished" && newStatus === "finished") {
      finished.push(dbMatch.id);
    }
  }

  for (const matchId of finished) {
    await inngest.send({ name: "match/finished", data: { matchId } });
  }

  return { synced, finished: finished.length };
}

export async function syncFinishedMatchEvents(matchId: string) {
  const match = await db.query.matches.findFirst({
    where: eq(matches.id, matchId),
  });

  if (!match?.apiExternalId || !isApiConfigured()) return;

  const events = await fetchFixtureEvents(match.apiExternalId);

  for (const event of events) {
    if (!["Goal", "Card"].includes(event.type)) continue;

    const team = await db.query.teams.findFirst({
      where: eq(teams.apiExternalId, event.team.id),
    });
    if (!team) continue;

    let playerId: string | null = null;
    let assistPlayerId: string | null = null;

    if (event.player?.id) {
      let player = await db.query.players.findFirst({
        where: eq(players.apiExternalId, event.player.id),
      });
      if (!player) {
        const [created] = await db
          .insert(players)
          .values({
            apiExternalId: event.player.id,
            teamId: team.id,
            name: event.player.name,
          })
          .returning();
        player = created;
      }
      playerId = player.id;
    }

    if (event.assist?.id) {
      let assistPlayer = await db.query.players.findFirst({
        where: eq(players.apiExternalId, event.assist.id),
      });
      if (!assistPlayer) {
        const [created] = await db
          .insert(players)
          .values({
            apiExternalId: event.assist.id,
            teamId: team.id,
            name: event.assist.name ?? "Unknown",
          })
          .returning();
        assistPlayer = created;
      }
      assistPlayerId = assistPlayer.id;
    }

    const eventType =
      event.type === "Goal"
        ? event.detail === "Penalty"
          ? "penalty_goal"
          : "goal"
        : event.detail === "Red Card"
          ? "red_card"
          : "yellow_card";

    await db
      .insert(matchEvents)
      .values({
        matchId,
        apiExternalId: event.time.elapsed,
        eventType: eventType as typeof matchEvents.$inferInsert.eventType,
        minute: event.time.elapsed,
        playerId,
        assistPlayerId,
        teamId: team.id,
        detail: event,
      })
      .onConflictDoNothing();
  }
}
