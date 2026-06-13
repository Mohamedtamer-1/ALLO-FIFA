import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getAllTeams } from "@/lib/queries";
import { db } from "@/db";
import { tournamentPredictions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { TournamentPredictionForm } from "@/components/predictions/TournamentPredictionForm";

export default async function TournamentPredictionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [teams, existingPredictions] = await Promise.all([
    getAllTeams(),
    db.query.tournamentPredictions.findMany({
      where: eq(tournamentPredictions.userId, session.user.id),
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold mb-1">Tournament Predictions</h1>
        <p className="text-muted">
          Pick teams advancing through each stage of the 2026 World Cup
        </p>
      </div>

      <TournamentPredictionForm teams={teams} existingPredictions={existingPredictions} />
    </div>
  );
}
