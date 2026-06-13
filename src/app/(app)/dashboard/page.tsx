import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserStats, getUpcomingMatches, getRecentScoredPredictions } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MatchCard } from "@/components/matches/MatchCard";
import { PointsBadge } from "@/components/shared/PointsBadge";
import { Trophy, Target, Medal, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { STAGE_LABELS } from "@/lib/constants";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.needsUsername) redirect("/onboarding/username");

  const [stats, upcoming, recent] = await Promise.all([
    getUserStats(session.user.id),
    getUpcomingMatches(session.user.id, 5),
    getRecentScoredPredictions(session.user.id, 5),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold mb-1">
          Welcome back{stats?.username ? `, @${stats.username}` : ""}!
        </h1>
        <p className="text-muted">Track your predictions and climb the leaderboard</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-trophy/10">
              <Trophy className="h-6 w-6 text-trophy" />
            </div>
            <div>
              <p className="text-sm text-muted">Total Points</p>
              <p className="font-mono text-3xl font-bold text-trophy">{stats?.totalPoints ?? 0}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-electric/10">
              <Medal className="h-6 w-6 text-electric" />
            </div>
            <div>
              <p className="text-sm text-muted">Global Rank</p>
              <p className="font-mono text-3xl font-bold">
                {stats?.rank ? `#${stats.rank}` : "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-success/10">
              <Target className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-sm text-muted">Predictions Made</p>
              <p className="font-mono text-3xl font-bold">{stats?.predictionCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-electric" />
            Upcoming Predictions
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/matches">View All</Link>
          </Button>
        </div>

        {upcoming.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted">
              No upcoming matches to predict. Check back soon!
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {upcoming.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-bold mb-4">Recent Points</h2>
        {recent.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted">
              No scored predictions yet. Make your first prediction!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {recent.map((pred) => (
              <Card key={pred.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {pred.match?.homeTeam.name} {pred.match?.homeScore ?? pred.predictedHomeScore}
                      {" - "}
                      {pred.match?.awayScore ?? pred.predictedAwayScore} {pred.match?.awayTeam.name}
                    </p>
                    <p className="text-xs text-muted">
                      {pred.match?.stage
                        ? STAGE_LABELS[pred.match.stage.stage] ?? pred.match.stage.displayName
                        : "Match"}{" "}
                      · {format(new Date(pred.updatedAt), "MMM d, yyyy")}
                    </p>
                  </div>
                  <PointsBadge points={pred.pointsEarned} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
