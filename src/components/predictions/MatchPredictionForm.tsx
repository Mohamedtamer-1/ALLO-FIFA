"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { TeamBadge } from "@/components/shared/TeamBadge";
import { CountdownTimer } from "@/components/shared/CountdownTimer";
import { Loader2, Minus, Plus, Lock } from "lucide-react";
import { POINTS, PREDICTION_LOCK_MINUTES } from "@/lib/constants";
import { formatKickoffWithZone } from "@/lib/datetime";
import { isPredictionLocked } from "@/lib/predictions";

interface Player {
  id: string;
  name: string;
  position?: string | null;
}

interface MatchPredictionFormProps {
  match: {
    id: string;
    kickoffAt: string;
    status: string;
    homeTeam: { id: string; name: string; code?: string | null; flagUrl?: string | null };
    awayTeam: { id: string; name: string; code?: string | null; flagUrl?: string | null };
  };
  existingPrediction?: {
    predictedHomeScore: number;
    predictedAwayScore: number;
    predictedWinnerId?: string | null;
    cleanSheetGkId?: string | null;
    goalscorers?: Array<{ playerId: string; player?: Player }>;
    assists?: Array<{ playerId: string; player?: Player }>;
  } | null;
  homePlayers: Player[];
  awayPlayers: Player[];
}

export function MatchPredictionForm({
  match,
  existingPrediction,
  homePlayers,
  awayPlayers,
}: MatchPredictionFormProps) {
  const router = useRouter();
  const [homeScore, setHomeScore] = useState(existingPrediction?.predictedHomeScore ?? 0);
  const [awayScore, setAwayScore] = useState(existingPrediction?.predictedAwayScore ?? 0);
  const [winnerId, setWinnerId] = useState<string | null>(
    existingPrediction?.predictedWinnerId ?? null
  );
  const [goalscorerIds, setGoalscorerIds] = useState<string[]>(
    existingPrediction?.goalscorers?.map((g) => g.playerId) ?? []
  );
  const [assistIds, setAssistIds] = useState<string[]>(
    existingPrediction?.assists?.map((a) => a.playerId) ?? []
  );
  const [cleanSheetGkId, setCleanSheetGkId] = useState<string | null>(
    existingPrediction?.cleanSheetGkId ?? null
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (homeScore > awayScore) setWinnerId(match.homeTeam.id);
    else if (awayScore > homeScore) setWinnerId(match.awayTeam.id);
    else setWinnerId(null);
  }, [homeScore, awayScore, match.homeTeam.id, match.awayTeam.id]);

  const allPlayers = [...homePlayers, ...awayPlayers];
  const goalkeepers = allPlayers.filter((p) => p.position === "Goalkeeper");

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  const locked = isPredictionLocked(match.kickoffAt, match.status);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/predictions/match/${match.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          predictedHomeScore: homeScore,
          predictedAwayScore: awayScore,
          predictedWinnerId: winnerId,
          goalscorerIds,
          assistIds,
          cleanSheetGkId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save prediction");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (locked) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Lock className="h-12 w-12 text-lock mx-auto mb-4" />
          <h3 className="font-display text-xl font-bold mb-2">Predictions Locked</h3>
          <p className="text-muted">
            Predictions lock {PREDICTION_LOCK_MINUTES} minutes before kickoff ({formatKickoffWithZone(match.kickoffAt)}).
            This match can no longer be edited.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <CountdownTimer kickoffAt={match.kickoffAt} status={match.status} />
        <span className="text-xs text-muted">{formatKickoffWithZone(match.kickoffAt)}</span>
        <div className="flex items-center gap-4">
          <TeamBadge name={match.homeTeam.name} code={match.homeTeam.code} flagUrl={match.homeTeam.flagUrl} />
          <span className="text-muted">vs</span>
          <TeamBadge name={match.awayTeam.name} code={match.awayTeam.code} flagUrl={match.awayTeam.flagUrl} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Exact Score
            <Badge variant="default">{POINTS.exact_score} pts</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center gap-8">
            <ScoreStepper value={homeScore} onChange={setHomeScore} label={match.homeTeam.code ?? "HOME"} />
            <span className="text-2xl font-bold text-muted">-</span>
            <ScoreStepper value={awayScore} onChange={setAwayScore} label={match.awayTeam.code ?? "AWAY"} />
          </div>
          <p className="text-center text-sm text-muted mt-4">
            Match winner: {POINTS.match_winner} pt — auto-selected from score
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Goalscorers
            <Badge variant="default">{POINTS.goalscorer} pts each</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PlayerGrid
            players={allPlayers}
            selected={goalscorerIds}
            onToggle={(id) => toggleId(goalscorerIds, id, setGoalscorerIds)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Assist Providers
            <Badge variant="default">{POINTS.assist} pts each</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PlayerGrid
            players={allPlayers}
            selected={assistIds}
            onToggle={(id) => toggleId(assistIds, id, setAssistIds)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Clean Sheet Goalkeeper
            <Badge variant="default">{POINTS.clean_sheet} pts</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {goalkeepers.map((gk) => (
              <button
                key={gk.id}
                type="button"
                onClick={() => setCleanSheetGkId(cleanSheetGkId === gk.id ? null : gk.id)}
                className={`p-3 rounded-lg border text-left text-sm transition-colors ${
                  cleanSheetGkId === gk.id
                    ? "border-trophy bg-trophy/10 text-trophy"
                    : "border-white/10 hover:border-white/20"
                }`}
              >
                {gk.name}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-live text-sm">{error}</p>}

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Prediction"}
      </Button>
    </form>
  );
}

function ScoreStepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" size="icon" onClick={() => onChange(Math.max(0, value - 1))}>
          <Minus className="h-4 w-4" />
        </Button>
        <span className="font-mono text-4xl font-bold w-12 text-center">{value}</span>
        <Button type="button" variant="secondary" size="icon" onClick={() => onChange(Math.min(20, value + 1))}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function PlayerGrid({
  players,
  selected,
  onToggle,
}: {
  players: Player[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  if (players.length === 0) {
    return <p className="text-muted text-sm">No players available yet.</p>;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
      {players.map((player) => (
        <button
          key={player.id}
          type="button"
          onClick={() => onToggle(player.id)}
          className={`p-2 rounded-lg border text-left text-xs transition-colors ${
            selected.includes(player.id)
              ? "border-electric bg-electric/10 text-electric"
              : "border-white/10 hover:border-white/20"
          }`}
        >
          {player.name}
        </button>
      ))}
    </div>
  );
}
