import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { POINTS } from "@/lib/constants";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const rules = [
  { label: "Correct Match Winner", points: POINTS.match_winner },
  { label: "Correct Goalscorer (each)", points: POINTS.goalscorer },
  { label: "Correct Assist Provider (each)", points: POINTS.assist },
  { label: "Correct Goalkeeper Clean Sheet", points: POINTS.clean_sheet },
  { label: "Exact Match Score", points: POINTS.exact_score },
  { label: "Correct Group Stage Qualifier", points: POINTS.group_qualifier },
  { label: "Correct Round of 16 Qualifier", points: POINTS.round_of_16_qualifier },
  { label: "Correct Quarter-Final Qualifier", points: POINTS.quarter_final_qualifier },
  { label: "Correct Semi-Final Qualifier", points: POINTS.semi_final_qualifier },
  { label: "Correct Finalist", points: POINTS.finalist },
];

export default function RulesPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="ghost" size="icon">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="font-display text-3xl font-bold">Scoring Rules</h1>
          <p className="text-muted">How points are awarded in Allo FIFA</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prediction Deadline</CardTitle>
        </CardHeader>
        <CardContent className="text-muted">
          Match predictions can be submitted or edited until{" "}
          <strong className="text-lock">15 minutes before kickoff (Egypt Time)</strong>. After that, predictions
          are automatically locked and cannot be changed.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Match-Level Points</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rules.slice(0, 5).map((rule) => (
            <div key={rule.label} className="flex items-center justify-between">
              <span>{rule.label}</span>
              <Badge variant="default">{rule.points} pt{rule.points > 1 ? "s" : ""}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tournament-Level Points</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rules.slice(5).map((rule) => (
            <div key={rule.label} className="flex items-center justify-between">
              <span>{rule.label}</span>
              <Badge variant="default">{rule.points} pt{rule.points > 1 ? "s" : ""}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Automated Scoring</CardTitle>
        </CardHeader>
        <CardContent className="text-muted">
          Points are calculated automatically after each match concludes. Live match data is synced
          from API-Football, and the scoring engine distributes points to all users based on their
          predictions. Leaderboard rankings update in real-time.
        </CardContent>
      </Card>
    </div>
  );
}
