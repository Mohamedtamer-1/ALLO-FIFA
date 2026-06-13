import "dotenv/config";
import { seedWorldCupFromProvider } from "../lib/world-cup/seed-and-sync";

async function main() {
  console.log("🌍 Syncing World Cup data from configured provider...\n");
  try {
    const result = await seedWorldCupFromProvider();
    console.log("\n✅ Sync complete!");
    console.log(`   Teams:     ${result.teams}`);
    console.log(`   Groups:    ${result.groups}`);
    console.log(`   Matches:   ${result.matches}`);
    console.log(`   Players:   ${result.players}`);
    console.log(`   Standings: ${result.standings}`);
  } catch (error) {
    console.error("\n❌ Sync failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();
