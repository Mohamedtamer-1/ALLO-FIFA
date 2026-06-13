import "dotenv/config";
import { execSync } from "child_process";
import path from "path";
import { cleanTournamentData, countTournamentRows } from "@/lib/world-cup/cleanup";
import { seedFromJsonFile } from "@/lib/world-cup/seed-and-sync";
import path from "path";
import { seedPlayersFromPdf } from "@/lib/world-cup/seed-pdf-players";

async function main() {
  const skipPlayers = process.argv.includes("--skip-players");

  console.log("🔄 Resetting World Cup 2026 database...\n");

  console.log("Step 1/4: Clean tournament data");
  await cleanTournamentData({ clearSyncLogs: true, resetUserPoints: true });
  const afterClean = await countTournamentRows();
  console.log("   Remaining:", afterClean, "\n");

  console.log("Step 2/4: Regenerate official world-cup.json");
  execSync("npx tsx src/scripts/generate-world-cup-json.ts", { stdio: "inherit" });

  console.log("\nStep 3/4: Import teams, groups, and matches into Neon");
  const result = await seedFromJsonFile(process.env.WORLD_CUP_JSON_PATH);
  console.log("   Import:", result);

  if (!skipPlayers) {
    console.log("\nStep 4/4: Import full squads from FIFA squad list PDF");
    const pdfPath = path.join(process.cwd(), "SquadLists-English.pdf");
    const squads = await seedPlayersFromPdf(pdfPath, { updateJson: true });
    console.log("   Squads:", squads);
  } else {
    console.log("\nStep 4/4: Skipped (--skip-players). Run npm run db:seed:pdf-players later.");
  }

  console.log("\n✅ World Cup 2026 reset complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
