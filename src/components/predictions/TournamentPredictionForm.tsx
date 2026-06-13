"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TeamBadge } from "@/components/shared/TeamBadge";
import { POINTS } from "@/lib/constants";
import { Loader2 } from "lucide-react";

interface Team {
  id: string;
  name: string;
  code?: string | null;
  flagUrl?: string | null;
  group?: { id: string; code: string } | null;
}

interface TournamentPredictionFormProps {
  teams: Team[];
  existingPredictions?: Array<{
    targetType: string;
    teamId: string;
    groupId?: string | null;
    predictedPosition?: number | null;
  }>;
}

const STAGES = [
  { key: "group_qualifier", label: "Group Stage Qualifiers", points: POINTS.group_qualifier },
  { key: "round_of_32", label: "Round of 32", points: POINTS.round_of_32 },
  { key: "round_of_16", label: "Round of 16", points: POINTS.round_of_16_qualifier },
  { key: "quarter_final", label: "Quarter-Finals", points: POINTS.quarter_final_qualifier },
  { key: "semi_final", label: "Semi-Finals", points: POINTS.semi_final_qualifier },
  { key: "finalist", label: "Finalists", points: POINTS.finalist },
] as const;

export function TournamentPredictionForm({
  teams,
  existingPredictions = [],
}: TournamentPredictionFormProps) {
  const [selected, setSelected] = useState<Record<string, string[]>>(
    existingPredictions.reduce(
      (acc, p) => {
        if (!acc[p.targetType]) acc[p.targetType] = [];
        acc[p.targetType].push(p.teamId);
        return acc;
      },
      {} as Record<string, string[]>
    )
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function toggleTeam(stageKey: string, teamId: string) {
    const current = selected[stageKey] ?? [];
    const updated = current.includes(teamId)
      ? current.filter((id) => id !== teamId)
      : [...current, teamId];

    setSelected((prev) => ({ ...prev, [stageKey]: updated }));

    setSaving(stageKey);
    setMessage("");
    try {
      if (current.includes(teamId)) return;

      const res = await fetch("/api/predictions/tournament", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: stageKey,
          teamId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setMessage(data.error ?? "Failed to save");
        setSelected((prev) => ({
          ...prev,
          [stageKey]: current,
        }));
      } else {
        setMessage("Saved!");
        setTimeout(() => setMessage(""), 2000);
      }
    } finally {
      setSaving(null);
    }
  }

  const groupedTeams = teams.reduce(
    (acc, team) => {
      const groupCode = team.group?.code ?? "Other";
      if (!acc[groupCode]) acc[groupCode] = [];
      acc[groupCode].push(team);
      return acc;
    },
    {} as Record<string, Team[]>
  );

  return (
    <div className="space-y-6">
      {message && <p className="text-success text-sm text-center">{message}</p>}

      {STAGES.map((stage) => (
        <Card key={stage.key}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-lg">
              {stage.label}
              <Badge variant="default">{stage.points} pts each</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {saving === stage.key && (
              <div className="flex items-center gap-2 text-muted text-sm mb-3">
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </div>
            )}
            <div className="space-y-4">
              {Object.entries(groupedTeams).map(([groupCode, groupTeams]) => (
                <div key={groupCode}>
                  <p className="text-xs text-muted mb-2 uppercase tracking-wider">
                    Group {groupCode}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {groupTeams.map((team) => {
                      const isSelected = (selected[stage.key] ?? []).includes(team.id);
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => toggleTeam(stage.key, team.id)}
                          className={`flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                            isSelected
                              ? "border-trophy bg-trophy/10"
                              : "border-white/10 hover:border-white/20"
                          }`}
                        >
                          <TeamBadge
                            name={team.name}
                            code={team.code}
                            flagUrl={team.flagUrl}
                            size="sm"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
