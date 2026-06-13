import "dotenv/config";
import { runDailyResultsSync } from "@/lib/world-cup/seed-and-sync";

async function main() {
  console.log("🔄 Daily World Cup results synchronization\n");
  const result = await runDailyResultsSync();
  console.log("\nSummary:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
