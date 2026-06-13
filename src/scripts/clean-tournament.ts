import "dotenv/config";
import { cleanTournamentData, countTournamentRows } from "@/lib/world-cup/cleanup";

async function main() {
  const keepLogs = process.argv.includes("--keep-logs");
  const keepPoints = process.argv.includes("--keep-points");

  console.log("🧹 Cleaning all tournament data (teams, groups, matches, players, predictions)...\n");

  const result = await cleanTournamentData({
    clearSyncLogs: !keepLogs,
    resetUserPoints: !keepPoints,
  });

  const counts = await countTournamentRows();

  console.log("\n✅ Cleanup complete:");
  console.log("   Tables cleared:", result.tablesCleared.join(", "));
  console.log("   Users reset:", result.usersReset);
  console.log("   Remaining rows:", counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
