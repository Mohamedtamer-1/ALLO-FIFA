import { notFound } from "next/navigation";
import { getMatchById, getPlayersByTeam } from "@/lib/queries";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { matchPredictions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { MatchPredictionForm } from "@/components/predictions/MatchPredictionForm";

export default async function MatchPredictionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const match = await getMatchById(id);
  if (!match) notFound();

  const [homePlayers, awayPlayers, existingPrediction] = await Promise.all([
    getPlayersByTeam(match.homeTeamId),
    getPlayersByTeam(match.awayTeamId),
    db.query.matchPredictions.findFirst({
      where: and(
        eq(matchPredictions.matchId, id),
        eq(matchPredictions.userId, session.user.id)
      ),
      with: {
        goalscorers: { with: { player: true } },
        assists: { with: { player: true } },
      },
    }),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold mb-1">Match Prediction</h1>
        <p className="text-muted">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </p>
      </div>

      <MatchPredictionForm
        match={{
          id: match.id,
          kickoffAt: match.kickoffAt.toISOString(),
          status: match.status,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
        }}
        existingPrediction={existingPrediction}
        homePlayers={homePlayers}
        awayPlayers={awayPlayers}
      />
    </div>
  );
}
