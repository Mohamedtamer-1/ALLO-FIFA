import { notFound } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getUserRank, getRecentScoredPredictions } from "@/lib/queries";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { PointsBadge } from "@/components/shared/PointsBadge";
import { format } from "date-fns";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const user = await db.query.users.findFirst({
    where: sql`LOWER(${users.username}) = LOWER(${username})`,
  });

  if (!user) notFound();

  const [rank, recent] = await Promise.all([
    getUserRank(user.id),
    getRecentScoredPredictions(user.id, 10),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Avatar className="h-20 w-20 ring-2 ring-trophy">
          <AvatarImage src={user.image ?? undefined} />
          <AvatarFallback className="text-2xl">
            {username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-display text-3xl font-bold">@{username}</h1>
          <p className="text-muted">{user.name}</p>
          <div className="flex gap-4 mt-2">
            <span className="font-mono text-trophy font-bold">{user.totalPoints} pts</span>
            {rank && <span className="text-muted">Rank #{rank}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted">Match Points</p>
            <p className="font-mono text-2xl font-bold">{user.matchPoints}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted">Tournament Points</p>
            <p className="font-mono text-2xl font-bold">{user.tournamentPoints}</p>
          </CardContent>
        </Card>
      </div>

      <section>
        <h2 className="font-display text-xl font-bold mb-4">Recent Results</h2>
        {recent.length === 0 ? (
          <p className="text-muted text-center py-8">No scored predictions yet.</p>
        ) : (
          <div className="space-y-3">
            {recent.map((pred) => (
              <Card key={pred.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {pred.match?.homeTeam.name} vs {pred.match?.awayTeam.name}
                    </p>
                    <p className="text-xs text-muted">
                      {format(new Date(pred.updatedAt), "MMM d, yyyy")}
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
