import "dotenv/config";
import path from "path";
import { seedPlayersFromPdf } from "@/lib/world-cup/seed-pdf-players";

async function main() {
  const args = process.argv.slice(2);
  const updateJson = args.includes("--update-json");
  const pdfArg = args.find((a) => !a.startsWith("--"));
  const pdfPath = pdfArg ?? path.join(process.cwd(), "SquadLists-English.pdf");

  console.log(`📋 Seeding squads from FIFA PDF: ${pdfPath}\n`);

  const result = await seedPlayersFromPdf(pdfPath, { updateJson });

  console.log("Squads parsed:", result.squadsParsed);
  console.log("Teams matched:", result.teamsMatched);
  console.log("Players inserted:", result.playersInserted);

  if (result.teamsMissing.length > 0) {
    console.warn("\n⚠️  Teams not found in database:");
    for (const t of result.teamsMissing) console.warn(`   - ${t}`);
    console.warn("\nRun npm run db:import:json first to load teams.");
  }

  if (result.jsonUpdated && result.jsonPath) {
    console.log(`\nUpdated ${result.jsonPath} with ${result.playersInserted} players`);
  }

  console.log("\n✅ PDF squad import complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
