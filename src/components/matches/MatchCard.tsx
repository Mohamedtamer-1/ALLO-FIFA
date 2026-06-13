import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TeamBadge } from "@/components/shared/TeamBadge";
import { CountdownTimer } from "@/components/shared/CountdownTimer";
import { STAGE_LABELS } from "@/lib/constants";
import { formatKickoffWithZone } from "@/lib/datetime";
import { isPredictionLocked } from "@/lib/predictions";
import { ChevronRight } from "lucide-react";

interface MatchCardProps {
  match: {
    id: string;
    kickoffAt: string | Date;
    status: string;
    homeScore?: number | null;
    awayScore?: number | null;
    homeTeam: { id: string; name: string; code?: string | null; flagUrl?: string | null };
    awayTeam: { id: string; name: string; code?: string | null; flagUrl?: string | null };
    stage?: { stage: string; displayName: string } | null;
    hasPrediction?: boolean;
  };
}

export function MatchCard({ match }: MatchCardProps) {
  const isLive = ["live", "halftime"].includes(match.status);
  const isFinished = match.status === "finished";
  const isLocked = isPredictionLocked(match.kickoffAt, match.status);

  return (
    <Card className="hover:border-trophy/30 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">
              {match.stage ? STAGE_LABELS[match.stage.stage] ?? match.stage.displayName : "Match"}
            </span>
            {isLive && <Badge variant="live">LIVE</Badge>}
            {isFinished && <Badge variant="outline">FT</Badge>}
            {!isLive && !isFinished && (
              <CountdownTimer kickoffAt={match.kickoffAt} status={match.status} />
            )}
          </div>
          <span className="text-xs text-muted">{formatKickoffWithZone(match.kickoffAt)}</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <TeamBadge
            name={match.homeTeam.name}
            code={match.homeTeam.code}
            flagUrl={match.homeTeam.flagUrl}
            className="flex-1"
          />

          <div className="font-mono text-xl font-bold text-center min-w-[80px]">
            {isFinished || isLive ? (
              <span>
                {match.homeScore ?? 0} - {match.awayScore ?? 0}
              </span>
            ) : (
              <span className="text-muted text-base">vs</span>
            )}
          </div>

          <TeamBadge
            name={match.awayTeam.name}
            code={match.awayTeam.code}
            flagUrl={match.awayTeam.flagUrl}
            className="flex-1 flex-row-reverse"
          />
        </div>

        {!isFinished && !isLocked && (
          <div className="mt-4 flex justify-end">
            <Button asChild size="sm" variant={match.hasPrediction ? "secondary" : "default"}>
              <Link href={`/predict/match/${match.id}`}>
                {match.hasPrediction ? "Edit Prediction" : "Predict Now"}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
