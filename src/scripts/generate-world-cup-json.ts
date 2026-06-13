/**
 * Generates data/world-cup/world-cup.json — Official 2026 World Cup (48 teams, 72 group matches)
 * Run: npx tsx src/scripts/generate-world-cup-json.ts
 */
import fs from "fs";
import path from "path";
import type { ProviderMatch, ProviderWorldCupBundle } from "@/lib/data-provider/types";
import {
  OFFICIAL_GROUPS,
  GROUP_MATCHDAYS,
  ROUND_ROBIN,
  OPENING_FIXTURES,
} from "@/data/world-cup-2026-official";

function flagUrl(code: string) {
  return `https://flagcdn.com/w80/${code}.png`;
}

function buildGroupMatches(): ProviderMatch[] {
  const matches: ProviderMatch[] = [];
  let matchNum = 0;

  const openingByKey = new Map(
    OPENING_FIXTURES.map((f) => [`${f.group}:${f.home}:${f.away}`, f.kickoffAt])
  );

  for (const groupCode of Object.keys(OFFICIAL_GROUPS).sort()) {
    const teams = OFFICIAL_GROUPS[groupCode];
    const matchdays = GROUP_MATCHDAYS[groupCode];

    ROUND_ROBIN.forEach(([hi, ai], roundIdx) => {
      const home = teams[hi];
      const away = teams[ai];
      const matchday = Math.floor(roundIdx / 2);
      const date = matchdays[matchday];

      const openingKey = `${groupCode}:${home.id}:${away.id}`;
      const reverseKey = `${groupCode}:${away.id}:${home.id}`;
      const kickoffAt =
        openingByKey.get(openingKey) ??
        openingByKey.get(reverseKey) ??
        `${date}T${17 + (roundIdx % 3) * 2}:00:00.000Z`;

      matchNum++;
      matches.push({
        externalId: `m${matchNum}`,
        homeTeamExternalId: home.id,
        awayTeamExternalId: away.id,
        kickoffAt,
        status: "scheduled",
        homeScore: null,
        awayScore: null,
        stage: "group",
        groupCode,
        round: `Group ${groupCode} - MD${matchday + 1}`,
      });
    });
  }

  return matches.sort(
    (a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime()
  );
}

function generate(): ProviderWorldCupBundle {
  const teams = [];
  const groups = [];
  const players: ProviderWorldCupBundle["players"] = [];
  const groupCodes = Object.keys(OFFICIAL_GROUPS).sort();

  for (const code of groupCodes) {
    const members = OFFICIAL_GROUPS[code];
    groups.push({
      code,
      name: `Group ${code}`,
      teamExternalIds: members.map((t) => t.id),
    });
    for (const t of members) {
      teams.push({
        externalId: t.id,
        name: t.name,
        code: t.code,
        flagUrl: flagUrl(t.flag),
        groupCode: code,
      });
    }
  }

  const matches = buildGroupMatches();

  const standingsGroups = groupCodes.map((code) => ({
    code,
    name: `Group ${code}`,
    rows: OFFICIAL_GROUPS[code].map((t, i) => ({
      groupCode: code,
      teamExternalId: t.id,
      position: i + 1,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      isQualified: false,
    })),
  }));

  return {
    season: 2026,
    teams,
    groups,
    players,
    matches,
    standings: { groups: standingsGroups, knockoutQualifiers: [] },
    matchDetails: {},
  };
}

const bundle = generate();
const outPath = path.join(process.cwd(), "data", "world-cup", "world-cup.json");
fs.writeFileSync(outPath, JSON.stringify(bundle, null, 2), "utf-8");

console.log(`✅ Generated ${outPath}`);
console.log(`   Teams:   ${bundle.teams.length}`);
console.log(`   Groups:  ${bundle.groups.length}`);
console.log(`   Players: ${bundle.players.length} (use npm run db:seed:players for full squads)`);
console.log(`   Matches: ${bundle.matches.length} (chronological group stage)`);
