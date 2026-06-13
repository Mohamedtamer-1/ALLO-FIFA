import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { Trophy, Medal } from "lucide-react";

interface LeaderboardEntry {
  rank: number;
  username?: string | null;
  name: string;
  image?: string | null;
  totalPoints: number;
  matchPoints: number;
  tournamentPoints: number;
}

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}

export function LeaderboardTable({ entries, currentUserId }: LeaderboardTableProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-12 text-muted">
        No rankings yet. Be the first to predict!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.slice(0, 3).length >= 3 && <LeaderboardPodium entries={entries.slice(0, 3)} />}

      <div className="glass rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-muted">
              <th className="p-4 w-16">Rank</th>
              <th className="p-4">Player</th>
              <th className="p-4 text-right hidden sm:table-cell">Match</th>
              <th className="p-4 text-right hidden sm:table-cell">Tournament</th>
              <th className="p-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.rank}
                className={cn(
                  "border-b border-white/5 transition-colors",
                  entry.username && currentUserId ? "" : "",
                  entry.rank <= 3 && "bg-trophy/5"
                )}
              >
                <td className="p-4">
                  <RankBadge rank={entry.rank} />
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={entry.image ?? undefined} />
                      <AvatarFallback>
                        {(entry.username ?? entry.name).slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {entry.username ? `@${entry.username}` : entry.name}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-right font-mono hidden sm:table-cell text-muted">
                  {entry.matchPoints}
                </td>
                <td className="p-4 text-right font-mono hidden sm:table-cell text-muted">
                  {entry.tournamentPoints}
                </td>
                <td className="p-4 text-right font-mono font-bold text-trophy">
                  {entry.totalPoints}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <Trophy className="h-5 w-5 text-trophy" />;
  if (rank === 2) return <Medal className="h-5 w-5 text-gray-300" />;
  if (rank === 3) return <Medal className="h-5 w-5 text-amber-700" />;
  return <span className="font-mono text-muted">#{rank}</span>;
}

function LeaderboardPodium({ entries }: { entries: LeaderboardEntry[] }) {
  const [first, second, third] = entries;
  const podium = [second, first, third].filter(Boolean);

  return (
    <div className="flex items-end justify-center gap-4 py-8">
      {podium.map((entry, i) => {
        const heights = ["h-24", "h-32", "h-20"];
        const ranks = [2, 1, 3];
        return (
          <div key={entry.rank} className="flex flex-col items-center gap-2">
            <Avatar className={i === 1 ? "h-16 w-16 ring-2 ring-trophy" : "h-12 w-12"}>
              <AvatarImage src={entry.image ?? undefined} />
              <AvatarFallback>{(entry.username ?? entry.name).slice(0, 2)}</AvatarFallback>
            </Avatar>
            <p className="text-sm font-medium truncate max-w-[100px]">
              @{entry.username ?? entry.name}
            </p>
            <p className="font-mono text-trophy font-bold">{entry.totalPoints}</p>
            <div
              className={cn(
                "w-24 rounded-t-lg bg-gradient-to-t from-pitch to-pitch-light border border-trophy/20 flex items-center justify-center font-display font-bold text-trophy",
                heights[i]
              )}
            >
              #{ranks[i]}
            </div>
          </div>
        );
      })}
    </div>
  );
}
