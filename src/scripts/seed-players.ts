import "dotenv/config";
import { seedPlayersFromPdf } from "@/lib/world-cup/seed-pdf-players";

async function main() {
  console.log("⚠️  db:seed:players now uses the official FIFA squad list PDF.");
  console.log("   FotMob / API-Football are no longer used for player data.\n");
  const result = await seedPlayersFromPdf(undefined, { updateJson: process.argv.includes("--update-json") });
  console.log("\n✅ Done:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
