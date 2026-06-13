import { getLeaderboard } from "@/lib/queries";
import { auth } from "@/lib/auth";
import { getUserRank } from "@/lib/queries";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { Card, CardContent } from "@/components/ui/card";

export default async function LeaderboardPage() {
  const session = await auth();
  const entries = await getLeaderboard(50, 0);
  const ranked = entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  let currentUserEntry = null;
  if (session?.user?.id) {
    const rank = await getUserRank(session.user.id);
    const entry = ranked.find((e) => e.id === session.user!.id);
    if (entry) {
      currentUserEntry = { ...entry, rank };
    } else if (rank) {
      const allEntries = await getLeaderboard(1000, 0);
      const userEntry = allEntries.find((e) => e.id === session.user!.id);
      if (userEntry) {
        currentUserEntry = { ...userEntry, rank };
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold mb-1">Global Leaderboard</h1>
        <p className="text-muted">Top predictors of the 2026 World Cup</p>
      </div>

      {currentUserEntry && (
        <Card className="border-electric/30">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Your Rank</p>
              <p className="font-display text-2xl font-bold text-electric">
                #{currentUserEntry.rank}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted">Your Points</p>
              <p className="font-mono text-2xl font-bold text-trophy">
                {currentUserEntry.totalPoints}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <LeaderboardTable
        entries={ranked}
        currentUserId={session?.user?.id}
      />
    </div>
  );
}
