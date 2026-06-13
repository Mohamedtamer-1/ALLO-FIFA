import "dotenv/config";
import fs from "fs";
import path from "path";
import { fotmobClient, teamNameMatchesDbCode } from "@/lib/fotmob/client";
import { db } from "@/db";

async function main() {
  console.log("🔍 Discovering FotMob team IDs from World Cup page...\n");

  const fotmobTeams = await fotmobClient.getWorldCupTeams();
  const dbTeams = await db.query.teams.findMany();

  const map: Record<string, number> = {};

  for (const t of dbTeams) {
    const code = (t.code ?? t.name.slice(0, 3)).toLowerCase();
    const match = fotmobTeams.find((ft) => teamNameMatchesDbCode(ft.name, code, t.name));
    if (match) {
      map[code] = match.id;
      console.log(`  ${t.name} (${code}) → ${match.id}`);
    } else {
      console.log(`  ⚠️  ${t.name} (${code}) — no match`);
    }
  }

  const outPath = path.join(process.cwd(), "data", "world-cup", "fotmob-team-ids.json");
  fs.writeFileSync(outPath, JSON.stringify(map, null, 2), "utf-8");
  console.log(`\n✅ Wrote ${Object.keys(map).length} entries to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
