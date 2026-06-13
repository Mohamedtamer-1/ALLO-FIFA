import { getMatches } from "@/lib/queries";
import { MatchCard } from "@/components/matches/MatchCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { APP_TIMEZONE_LABEL } from "@/lib/datetime";

export default async function MatchesPage() {
  const allMatches = await getMatches();

  const stages = [
    { key: "all", label: "All" },
    { key: "group", label: "Group Stage" },
    { key: "round_of_32", label: "Round of 32" },
    { key: "round_of_16", label: "Round of 16" },
    { key: "quarter_final", label: "Quarters" },
    { key: "semi_final", label: "Semis" },
    { key: "final", label: "Final" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold mb-1">Matches</h1>
        <p className="text-muted">All 2026 World Cup fixtures · times shown in {APP_TIMEZONE_LABEL}</p>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="flex-wrap h-auto">
          {stages.map((stage) => (
            <TabsTrigger key={stage.key} value={stage.key}>
              {stage.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {stages.map((stage) => {
          const filtered =
            stage.key === "all"
              ? allMatches
              : allMatches.filter((m) => m.stage?.stage === stage.key);

          return (
            <TabsContent key={stage.key} value={stage.key}>
              {filtered.length === 0 ? (
                <p className="text-center text-muted py-12">No matches in this stage.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filtered.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
