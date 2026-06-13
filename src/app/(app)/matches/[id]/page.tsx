import { notFound } from "next/navigation";
import { getMatchById } from "@/lib/queries";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { matchPredictions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { MatchCard } from "@/components/matches/MatchCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STAGE_LABELS } from "@/lib/constants";

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const match = await getMatchById(id);
  if (!match) notFound();

  const session = await auth();
  let userPrediction = null;
  if (session?.user?.id) {
    userPrediction = await db.query.matchPredictions.findFirst({
      where: and(
        eq(matchPredictions.matchId, id),
        eq(matchPredictions.userId, session.user.id)
      ),
    });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <MatchCard match={match} />

      {match.events && match.events.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Match Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {match.events.map((event) => (
              <div key={event.id} className="flex items-center gap-3 text-sm">
                <span className="font-mono text-muted w-8">{event.minute}&apos;</span>
                <Badge variant="outline">{event.eventType.replace("_", " ")}</Badge>
                <span>{event.player?.name ?? "Unknown"}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {userPrediction && (
        <Card>
          <CardHeader>
            <CardTitle>Your Prediction</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold mb-2">
              {userPrediction.predictedHomeScore} - {userPrediction.predictedAwayScore}
            </p>
            {userPrediction.isScored && (
              <Badge variant="success">+{userPrediction.pointsEarned} points earned</Badge>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
